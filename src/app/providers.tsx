import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateAuthProfile,
  type User,
} from 'firebase/auth';
import { CATALOG_TITLES, EDITORIAL_COLLECTIONS } from '../data/catalog';
import { BRAND, isMaturityAllowed } from '../config/brand';
import {
  auth,
  googleProvider,
  testFirestoreConnection,
} from '../services/firebase/client';
import {
  clearAllProgressHistory,
  createUserProfile,
  deleteUserProfile,
  ensureUserAccount,
  listProfileProgress,
  listProfileWatchlist,
  listUserNotifications,
  listUserProfiles,
  markNotificationRead,
  removeProgressEntry,
  removeWatchlistItem,
  sha256Hex,
  updateUserAccountPreferences,
  updateUserProfile,
  upsertPlaybackProgress,
  upsertWatchlistItem,
} from '../services/firebase/repository';
import { fetchProviderReadiness } from '../services/api/client';
import type {
  CatalogTitle,
  EditorialCollection,
  MaturityRating,
  PlaybackProgress,
  ProviderReadinessStatus,
  UserAccount,
  UserNotification,
  UserProfile,
  WatchlistItem,
} from '../types/domain';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  account: UserAccount | null;
  isDemoMode: boolean;
  isAdmin: boolean;
  profiles: UserProfile[];
  activeProfile: UserProfile | null;
  catalog: CatalogTitle[];
  visibleCatalog: CatalogTitle[];
  collections: EditorialCollection[];
  watchlist: WatchlistItem[];
  progress: PlaybackProgress[];
  notifications: UserNotification[];
  readiness: ProviderReadinessStatus | null;
  toasts: ToastMessage[];
  personalizationEnabled: boolean;
  setPersonalizationEnabled: (enabled: boolean) => void;
  notify: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<{ needsVerification: boolean }>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  enterDemoMode: () => void;
  selectProfile: (profileId: string, pinAttempt?: string) => Promise<boolean>;
  createProfile: (input: {
    name: string;
    avatarKey: string;
    language?: string;
    isRestricted?: boolean;
    maturityLimit?: MaturityRating;
    pinEnabled?: boolean;
    pin?: string;
    preferredGenres?: string[];
  }) => Promise<UserProfile>;
  editProfile: (
    profileId: string,
    updates: Partial<{
      name: string;
      avatarKey: string;
      language: string;
      isRestricted: boolean;
      maturityLimit: MaturityRating;
      pinEnabled: boolean;
      pin: string;
      preferredGenres: string[];
      autoplayNext: boolean;
      subtitlesDefault: boolean;
    }>
  ) => Promise<void>;
  removeProfile: (profileId: string) => Promise<void>;
  completeOnboarding: (genres: string[]) => Promise<void>;
  toggleWatchlist: (contentId: string, collectionTag?: string) => Promise<void>;
  toggleFavorite: (contentId: string) => Promise<void>;
  saveProgress: (entry: Omit<PlaybackProgress, 'ownerId' | 'profileId' | 'lastWatchedAt'>) => Promise<void>;
  deleteHistoryEntry: (contentId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  readNotification: (id: string) => Promise<void>;
  updateAccountName: (displayName: string) => Promise<void>;
  refreshReadiness: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEMO_DEFAULT_PROFILES: UserProfile[] = [
  {
    id: 'demo_primary',
    ownerId: 'demo_user',
    name: 'Alex',
    avatarKey: 'crimson-aperture',
    language: 'en',
    isRestricted: false,
    maturityLimit: 'TV-MA',
    pinEnabled: false,
    preferredGenres: ['Sci-Fi', 'Thriller', 'Documentary'],
    autoplayNext: true,
    subtitlesDefault: false,
  },
  {
    id: 'demo_kids',
    ownerId: 'demo_user',
    name: 'Family',
    avatarKey: 'emerald-frame',
    language: 'en',
    isRestricted: true,
    maturityLimit: 'PG',
    pinEnabled: false,
    preferredGenres: ['Animation', 'Nature', 'Adventure'],
    autoplayNext: true,
    subtitlesDefault: true,
  },
];

const DEMO_INITIAL_WATCHLIST: Record<string, WatchlistItem[]> = {
  demo_primary: [
    {
      ownerId: 'demo_user',
      profileId: 'demo_primary',
      contentId: 'meridian-ring',
      collectionTag: 'Weekend Queue',
      isFavorite: true,
    },
    {
      ownerId: 'demo_user',
      profileId: 'demo_primary',
      contentId: 'glass-headland',
      collectionTag: 'Watchlist',
      isFavorite: false,
    },
  ],
  demo_kids: [
    {
      ownerId: 'demo_user',
      profileId: 'demo_kids',
      contentId: 'lantern-automaton',
      collectionTag: 'Family Night',
      isFavorite: true,
    },
  ],
};

const DEMO_INITIAL_PROGRESS: Record<string, PlaybackProgress[]> = {
  demo_primary: [
    {
      ownerId: 'demo_user',
      profileId: 'demo_primary',
      contentId: 'meridian-ring',
      contentType: 'movie',
      positionSeconds: 1840,
      durationSeconds: 8520,
      completed: false,
    },
    {
      ownerId: 'demo_user',
      profileId: 'demo_primary',
      contentId: 'glass-headland',
      contentType: 'series',
      positionSeconds: 920,
      durationSeconds: 3360,
      completed: false,
      seasonNumber: 1,
      episodeNumber: 1,
      episodeId: 'gh-s1e1',
    },
  ],
  demo_kids: [],
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [progress, setProgress] = useState<PlaybackProgress[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);

  // Isolated in-memory stores for Demo Workspace Mode
  const [demoWatchlistMap, setDemoWatchlistMap] = useState<Record<string, WatchlistItem[]>>(
    DEMO_INITIAL_WATCHLIST
  );
  const [demoProgressMap, setDemoProgressMap] = useState<Record<string, PlaybackProgress[]>>(
    DEMO_INITIAL_PROGRESS
  );

  const [readiness, setReadiness] = useState<ProviderReadinessStatus | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [personalizationEnabled, setPersonalizationEnabled] = useState(true);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const refreshReadiness = useCallback(async () => {
    try {
      const status = await fetchProviderReadiness();
      setReadiness(status);
    } catch {
      // Ignore transient boot error
    }
  }, []);

  // Boot connection checks
  useEffect(() => {
    testFirestoreConnection();
    refreshReadiness();
  }, [refreshReadiness]);

  // Load profile-isolated watchlist & progress whenever activeProfileId changes
  const syncProfileData = useCallback(
    async (uid: string, profileId: string) => {
      if (isDemoMode) {
        setWatchlist(demoWatchlistMap[profileId] || []);
        setProgress(demoProgressMap[profileId] || []);
        return;
      }
      const [wl, pg] = await Promise.all([
        listProfileWatchlist(uid, profileId),
        listProfileProgress(uid, profileId),
      ]);
      setWatchlist(wl);
      setProgress(pg);
    },
    [demoProgressMap, demoWatchlistMap, isDemoMode]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        if (!isDemoMode) {
          setAccount(null);
          setProfiles([]);
          setActiveProfileId(null);
          setWatchlist([]);
          setProgress([]);
          setNotifications([]);
        }
        setAuthReady(true);
        return;
      }

      setIsDemoMode(false);
      try {
        const acc = await ensureUserAccount(user);
        setAccount(acc);

        let userProfiles = await listUserProfiles(user.uid);
        if (userProfiles.length === 0) {
          const defaultProfile = await createUserProfile(user.uid, {
            id: 'primary',
            name: acc.displayName.split(' ')[0] || 'Primary',
            avatarKey: 'crimson-aperture',
            language: 'en',
            isRestricted: false,
            maturityLimit: 'TV-MA',
            preferredGenres: ['Sci-Fi', 'Thriller'],
          });
          userProfiles = [defaultProfile];
          await updateUserAccountPreferences(user.uid, { activeProfileId: defaultProfile.id });
        }
        setProfiles(userProfiles);

        const chosenId =
          acc.activeProfileId && userProfiles.some((p) => p.id === acc.activeProfileId)
            ? acc.activeProfileId
            : userProfiles[0].id;
        setActiveProfileId(chosenId);

        const [wl, pg, notifs] = await Promise.all([
          listProfileWatchlist(user.uid, chosenId),
          listProfileProgress(user.uid, chosenId),
          listUserNotifications(user.uid),
        ]);
        setWatchlist(wl);
        setProgress(pg);
        setNotifications(notifs);
      } catch (err) {
        console.error('Auth bootstrap error:', err);
        notify('Account synchronization encountered a permission check. Please verify your email.', 'warning');
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [isDemoMode, notify]);

  // Keep demo profile watchlist & progress synchronized on profile switch
  useEffect(() => {
    if (isDemoMode && activeProfileId) {
      setWatchlist(demoWatchlistMap[activeProfileId] || []);
      setProgress(demoProgressMap[activeProfileId] || []);
    }
  }, [activeProfileId, demoProgressMap, demoWatchlistMap, isDemoMode]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || null,
    [profiles, activeProfileId]
  );

  const isAdmin = useMemo(() => {
    if (isDemoMode || !firebaseUser) return false;
    return (
      Boolean(firebaseUser.emailVerified) &&
      (firebaseUser.email?.toLowerCase() === BRAND.primaryAdminEmail ||
        account?.role === 'platform_admin' ||
        account?.role === 'content_admin')
    );
  }, [account?.role, firebaseUser, isDemoMode]);

  const visibleCatalog = useMemo(() => {
    const limit = activeProfile?.maturityLimit || 'TV-MA';
    return CATALOG_TITLES.filter(
      (title) => title.published && isMaturityAllowed(title.maturityRating, limit)
    );
  }, [activeProfile?.maturityLimit]);

  const loginWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    setIsDemoMode(false);
    notify('Signed in with Google.', 'success');
  }, [notify]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        notify('Please verify your email address before saving library updates.', 'warning');
      } else {
        notify('Welcome back to VELOR.', 'success');
      }
      setIsDemoMode(false);
    },
    [notify]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateAuthProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      await sendEmailVerification(cred.user);
      setIsDemoMode(false);
      notify('Account created. Verification email sent.', 'success');
      return { needsVerification: !cred.user.emailVerified };
    },
    [notify]
  );

  const sendPasswordReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      notify('Password reset email dispatched.', 'success');
    },
    [notify]
  );

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setIsDemoMode(false);
    setAccount(null);
    setProfiles([]);
    setActiveProfileId(null);
    setWatchlist([]);
    setProgress([]);
    notify('Signed out cleanly.', 'info');
  }, [firebaseUser, notify]);

  const deleteAccount = useCallback(async () => {
    if (!firebaseUser) return;
    await deleteUser(firebaseUser);
    setAccount(null);
    setProfiles([]);
    setActiveProfileId(null);
    notify('Account removed.', 'info');
  }, [firebaseUser, notify]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setAccount({
      uid: 'demo_user',
      email: 'guest@velor.demo',
      displayName: 'Demo Viewer',
      role: 'user',
      subscriptionTier: 'free',
      subscriptionStatus: 'inactive',
      activeProfileId: 'demo_primary',
      onboardingCompleted: true,
    });
    setProfiles(DEMO_DEFAULT_PROFILES);
    setActiveProfileId('demo_primary');
    setNotifications([
      {
        id: 'demo_notif_1',
        ownerId: 'demo_user',
        title: 'Demo Workspace Active',
        message:
          'You are browsing in local Demo Mode with authorized public sample streams. Sign in to synchronize profiles and watchlists to Firestore.',
        category: 'system',
        read: false,
      },
    ]);
    notify('Entered Demo Workspace Mode (local session).', 'info');
  }, [notify]);

  const selectProfile = useCallback(
    async (profileId: string, pinAttempt?: string): Promise<boolean> => {
      const target = profiles.find((p) => p.id === profileId);
      if (!target) return false;
      if (target.pinEnabled && target.pinHash) {
        if (!pinAttempt) return false;
        const attemptHash = await sha256Hex(pinAttempt.trim());
        if (attemptHash !== target.pinHash) {
          notify('Incorrect profile PIN.', 'error');
          return false;
        }
      }

      setActiveProfileId(profileId);
      if (firebaseUser && !isDemoMode) {
        await updateUserAccountPreferences(firebaseUser.uid, { activeProfileId: profileId });
        await syncProfileData(firebaseUser.uid, profileId);
      }
      notify(`Switched to ${target.name}`, 'success');
      return true;
    },
    [firebaseUser, isDemoMode, notify, profiles, syncProfileData]
  );

  const createProfile = useCallback(
    async (input: {
      name: string;
      avatarKey: string;
      language?: string;
      isRestricted?: boolean;
      maturityLimit?: MaturityRating;
      pinEnabled?: boolean;
      pin?: string;
      preferredGenres?: string[];
    }): Promise<UserProfile> => {
      if (isDemoMode || !firebaseUser) {
        const pinHash = input.pin ? await sha256Hex(input.pin.trim()) : undefined;
        const created: UserProfile = {
          id: `demo_${Date.now().toString(36)}`,
          ownerId: 'demo_user',
          name: input.name.trim().slice(0, 40) || 'Viewer',
          avatarKey: input.avatarKey,
          language: input.language || 'en',
          isRestricted: Boolean(input.isRestricted),
          maturityLimit: input.isRestricted ? 'PG' : input.maturityLimit || 'TV-MA',
          pinEnabled: Boolean(input.pinEnabled && pinHash),
          pinHash,
          preferredGenres: input.preferredGenres || [],
          autoplayNext: true,
          subtitlesDefault: false,
        };
        setProfiles((prev) => [...prev, created]);
        notify(`Profile "${created.name}" created.`, 'success');
        return created;
      }

      const created = await createUserProfile(firebaseUser.uid, input);
      setProfiles((prev) => [...prev, created]);
      notify(`Profile "${created.name}" saved.`, 'success');
      return created;
    },
    [firebaseUser, isDemoMode, notify]
  );

  const editProfile = useCallback(
    async (
      profileId: string,
      updates: Partial<{
        name: string;
        avatarKey: string;
        language: string;
        isRestricted: boolean;
        maturityLimit: MaturityRating;
        pinEnabled: boolean;
        pin: string;
        preferredGenres: string[];
        autoplayNext: boolean;
        subtitlesDefault: boolean;
      }>
    ) => {
      const pinHash = updates.pin ? await sha256Hex(updates.pin.trim()) : undefined;
      const nextUpdates = {
        ...updates,
        ...(pinHash ? { pinHash } : {}),
      };
      delete (nextUpdates as { pin?: string }).pin;

      if (firebaseUser && !isDemoMode) {
        await updateUserProfile(firebaseUser.uid, profileId, nextUpdates);
      }

      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, ...nextUpdates } : p))
      );
      notify('Profile preferences updated.', 'success');
    },
    [firebaseUser, isDemoMode, notify]
  );

  const removeProfile = useCallback(
    async (profileId: string) => {
      if (profiles.length <= 1) {
        notify('At least one viewing profile must remain on the account.', 'warning');
        return;
      }
      if (firebaseUser && !isDemoMode) {
        await deleteUserProfile(firebaseUser.uid, profileId);
      }
      const remaining = profiles.filter((p) => p.id !== profileId);
      setProfiles(remaining);
      if (activeProfileId === profileId && remaining[0]) {
        setActiveProfileId(remaining[0].id);
      }
      notify('Profile removed.', 'info');
    },
    [activeProfileId, firebaseUser, isDemoMode, notify, profiles]
  );

  const completeOnboarding = useCallback(
    async (genres: string[]) => {
      if (activeProfile) {
        await editProfile(activeProfile.id, { preferredGenres: genres });
      }
      if (firebaseUser && !isDemoMode) {
        await updateUserAccountPreferences(firebaseUser.uid, { onboardingCompleted: true });
      }
      setAccount((prev) => (prev ? { ...prev, onboardingCompleted: true } : prev));
      notify('Personalization preferences saved.', 'success');
    },
    [activeProfile, editProfile, firebaseUser, isDemoMode, notify]
  );

  const toggleWatchlist = useCallback(
    async (contentId: string, collectionTag = 'Watchlist') => {
      if (!activeProfile) {
        notify('Select or sign in to a profile to save titles.', 'warning');
        return;
      }
      const exists = watchlist.some((w) => w.contentId === contentId);

      if (isDemoMode || !firebaseUser) {
        setDemoWatchlistMap((prev) => {
          const list = prev[activeProfile.id] || [];
          const next = exists
            ? list.filter((w) => w.contentId !== contentId)
            : [
                {
                  ownerId: 'demo_user',
                  profileId: activeProfile.id,
                  contentId,
                  collectionTag,
                  isFavorite: false,
                },
                ...list,
              ];
          return { ...prev, [activeProfile.id]: next };
        });
        notify(exists ? 'Removed from My List.' : 'Added to My List.', 'success');
        return;
      }

      if (exists) {
        await removeWatchlistItem(firebaseUser.uid, activeProfile.id, contentId);
        setWatchlist((prev) => prev.filter((w) => w.contentId !== contentId));
        notify('Removed from My List.', 'info');
      } else {
        await upsertWatchlistItem(firebaseUser.uid, activeProfile.id, contentId, { collectionTag });
        setWatchlist((prev) => [
          {
            ownerId: firebaseUser.uid,
            profileId: activeProfile.id,
            contentId,
            collectionTag,
            isFavorite: false,
          },
          ...prev,
        ]);
        notify('Added to My List.', 'success');
      }
    },
    [activeProfile, firebaseUser, isDemoMode, notify, watchlist]
  );

  const toggleFavorite = useCallback(
    async (contentId: string) => {
      if (!activeProfile) return;
      const existing = watchlist.find((w) => w.contentId === contentId);
      const nextFav = existing ? !existing.isFavorite : true;

      if (isDemoMode || !firebaseUser) {
        setDemoWatchlistMap((prev) => {
          const list = prev[activeProfile.id] || [];
          const updated = existing
            ? list.map((w) => (w.contentId === contentId ? { ...w, isFavorite: nextFav } : w))
            : [
                {
                  ownerId: 'demo_user',
                  profileId: activeProfile.id,
                  contentId,
                  collectionTag: 'Favorites',
                  isFavorite: true,
                },
                ...list,
              ];
          return { ...prev, [activeProfile.id]: updated };
        });
        notify(nextFav ? 'Marked as Favorite.' : 'Removed Favorite.', 'success');
        return;
      }

      await upsertWatchlistItem(firebaseUser.uid, activeProfile.id, contentId, {
        collectionTag: existing?.collectionTag || 'Favorites',
        isFavorite: nextFav,
      });
      setWatchlist((prev) =>
        existing
          ? prev.map((w) => (w.contentId === contentId ? { ...w, isFavorite: nextFav } : w))
          : [
              {
                ownerId: firebaseUser.uid,
                profileId: activeProfile.id,
                contentId,
                collectionTag: 'Favorites',
                isFavorite: true,
              },
              ...prev,
            ]
      );
      notify(nextFav ? 'Marked as Favorite.' : 'Removed Favorite.', 'success');
    },
    [activeProfile, firebaseUser, isDemoMode, notify, watchlist]
  );

  const saveProgress = useCallback(
    async (entry: Omit<PlaybackProgress, 'ownerId' | 'profileId' | 'lastWatchedAt'>) => {
      if (!activeProfile) return;
      const fullEntry: PlaybackProgress = {
        ...entry,
        ownerId: firebaseUser?.uid || 'demo_user',
        profileId: activeProfile.id,
        lastWatchedAt: Date.now(),
      };

      if (isDemoMode || !firebaseUser) {
        setDemoProgressMap((prev) => {
          const list = prev[activeProfile.id] || [];
          const filtered = list.filter((p) => p.contentId !== entry.contentId);
          return { ...prev, [activeProfile.id]: [fullEntry, ...filtered] };
        });
        return;
      }

      await upsertPlaybackProgress(firebaseUser.uid, activeProfile.id, entry);
      setProgress((prev) => [
        fullEntry,
        ...prev.filter((p) => p.contentId !== entry.contentId),
      ]);
    },
    [activeProfile, firebaseUser, isDemoMode]
  );

  const deleteHistoryEntry = useCallback(
    async (contentId: string) => {
      if (!activeProfile) return;
      if (isDemoMode || !firebaseUser) {
        setDemoProgressMap((prev) => ({
          ...prev,
          [activeProfile.id]: (prev[activeProfile.id] || []).filter(
            (p) => p.contentId !== contentId
          ),
        }));
        notify('Removed from watch history.', 'info');
        return;
      }

      await removeProgressEntry(firebaseUser.uid, activeProfile.id, contentId);
      setProgress((prev) => prev.filter((p) => p.contentId !== contentId));
      notify('Removed from watch history.', 'info');
    },
    [activeProfile, firebaseUser, isDemoMode, notify]
  );

  const clearHistory = useCallback(async () => {
    if (!activeProfile) return;
    if (isDemoMode || !firebaseUser) {
      setDemoProgressMap((prev) => ({ ...prev, [activeProfile.id]: [] }));
      notify('Cleared profile watch history.', 'info');
      return;
    }
    await clearAllProgressHistory(firebaseUser.uid, activeProfile.id);
    setProgress([]);
    notify('Cleared profile watch history.', 'info');
  }, [activeProfile, firebaseUser, isDemoMode, notify]);

  const readNotification = useCallback(
    async (id: string) => {
      if (firebaseUser && !isDemoMode) {
        await markNotificationRead(firebaseUser.uid, id);
      }
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    },
    [firebaseUser, isDemoMode]
  );

  const updateAccountName = useCallback(
    async (displayName: string) => {
      if (firebaseUser && !isDemoMode) {
        await updateUserAccountPreferences(firebaseUser.uid, { displayName });
      }
      setAccount((prev) => (prev ? { ...prev, displayName: displayName.trim() } : prev));
      notify('Account display name updated.', 'success');
    },
    [firebaseUser, isDemoMode, notify]
  );

  const value: AppContextValue = {
    authReady,
    firebaseUser,
    account,
    isDemoMode,
    isAdmin,
    profiles,
    activeProfile,
    catalog: CATALOG_TITLES,
    visibleCatalog,
    collections: EDITORIAL_COLLECTIONS,
    watchlist,
    progress,
    notifications,
    readiness,
    toasts,
    personalizationEnabled,
    setPersonalizationEnabled,
    notify,
    dismissToast,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    sendPasswordReset,
    logout,
    deleteAccount,
    enterDemoMode,
    selectProfile,
    createProfile,
    editProfile,
    removeProfile,
    completeOnboarding,
    toggleWatchlist,
    toggleFavorite,
    saveProgress,
    deleteHistoryEntry,
    clearHistory,
    readNotification,
    updateAccountName,
    refreshReadiness,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
