import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './client';
import type {
  CatalogTitle,
  MaturityRating,
  PlaybackProgress,
  UserAccount,
  UserNotification,
  UserProfile,
  WatchlistItem,
} from '../../types/domain';

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

function assertValidId(id: string, label: string): string {
  const clean = id.trim();
  if (!ID_PATTERN.test(clean)) {
    throw new Error(`Invalid ${label} identifier.`);
  }
  return clean;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// -----------------------------------------------------------------------------
// User Account Operations
// -----------------------------------------------------------------------------
export async function ensureUserAccount(user: User): Promise<UserAccount> {
  const uid = assertValidId(user.uid, 'user');
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserAccount;
    }

    const displayName = (user.displayName || user.email?.split('@')[0] || 'Viewer').slice(0, 80);
    const email = (user.email || `${uid}@velor.local`).slice(0, 254);

    const payload = {
      uid,
      email,
      displayName,
      role: 'user' as const,
      subscriptionTier: 'free' as const,
      subscriptionStatus: 'inactive' as const,
      onboardingCompleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, payload);
    return {
      ...payload,
      role: 'user',
      subscriptionTier: 'free',
      subscriptionStatus: 'inactive',
      onboardingCompleted: false,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserAccountPreferences(
  uid: string,
  updates: {
    displayName?: string;
    activeProfileId?: string;
    onboardingCompleted?: boolean;
  }
): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const path = `users/${cleanUid}`;
  try {
    const cleanUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.displayName === 'string') {
      cleanUpdates.displayName = updates.displayName.trim().slice(0, 80) || 'Viewer';
    }
    if (typeof updates.activeProfileId === 'string') {
      cleanUpdates.activeProfileId = assertValidId(updates.activeProfileId, 'profile');
    }
    if (typeof updates.onboardingCompleted === 'boolean') {
      cleanUpdates.onboardingCompleted = updates.onboardingCompleted;
    }
    await updateDoc(doc(db, 'users', cleanUid), cleanUpdates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// -----------------------------------------------------------------------------
// Profile Operations (Isolated per user)
// -----------------------------------------------------------------------------
export async function listUserProfiles(uid: string): Promise<UserProfile[]> {
  const cleanUid = assertValidId(uid, 'user');
  const path = `users/${cleanUid}/profiles`;
  try {
    const q = query(collection(db, 'users', cleanUid, 'profiles'), where('ownerId', '==', cleanUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<UserProfile, 'id'>), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createUserProfile(
  uid: string,
  input: {
    id?: string;
    name: string;
    avatarKey: string;
    language?: string;
    isRestricted?: boolean;
    maturityLimit?: MaturityRating;
    pinEnabled?: boolean;
    pin?: string;
    preferredGenres?: string[];
  }
): Promise<UserProfile> {
  const cleanUid = assertValidId(uid, 'user');
  const profileId = assertValidId(
    input.id || `prof_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    'profile'
  );
  const path = `users/${cleanUid}/profiles/${profileId}`;

  try {
    const pinHash = input.pin && input.pin.trim().length > 0 ? await sha256Hex(input.pin.trim()) : undefined;
    const isRestricted = Boolean(input.isRestricted);
    const maturityLimit: MaturityRating = isRestricted
      ? input.maturityLimit && ['G', 'PG', 'PG-13'].includes(input.maturityLimit)
        ? input.maturityLimit
        : 'PG'
      : input.maturityLimit || 'TV-MA';

    const payload: Record<string, unknown> = {
      ownerId: cleanUid,
      name: input.name.trim().slice(0, 40) || 'Primary',
      avatarKey: input.avatarKey.slice(0, 40),
      language: (input.language || 'en').slice(0, 12),
      isRestricted,
      maturityLimit,
      pinEnabled: Boolean(input.pinEnabled && pinHash),
      preferredGenres: (input.preferredGenres || []).slice(0, 10).map((g) => g.slice(0, 40)),
      autoplayNext: true,
      subtitlesDefault: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (pinHash) {
      payload.pinHash = pinHash;
    }

    await setDoc(doc(db, 'users', cleanUid, 'profiles', profileId), payload);

    return {
      id: profileId,
      ownerId: cleanUid,
      name: payload.name as string,
      avatarKey: payload.avatarKey as string,
      language: payload.language as string,
      isRestricted,
      maturityLimit,
      pinEnabled: Boolean(payload.pinEnabled),
      pinHash,
      preferredGenres: payload.preferredGenres as string[],
      autoplayNext: true,
      subtitlesDefault: false,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  profileId: string,
  updates: Partial<{
    name: string;
    avatarKey: string;
    language: string;
    isRestricted: boolean;
    maturityLimit: MaturityRating;
    pinEnabled: boolean;
    pinHash: string;
    preferredGenres: string[];
    autoplayNext: boolean;
    subtitlesDefault: boolean;
  }>
): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const path = `users/${cleanUid}/profiles/${cleanPid}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (typeof updates.name === 'string') clean.name = updates.name.trim().slice(0, 40) || 'Viewer';
    if (typeof updates.avatarKey === 'string') clean.avatarKey = updates.avatarKey.slice(0, 40);
    if (typeof updates.language === 'string') clean.language = updates.language.slice(0, 12);
    if (typeof updates.isRestricted === 'boolean') clean.isRestricted = updates.isRestricted;
    if (updates.maturityLimit) clean.maturityLimit = updates.maturityLimit;
    if (typeof updates.pinEnabled === 'boolean') clean.pinEnabled = updates.pinEnabled;
    if (typeof updates.pinHash === 'string') clean.pinHash = updates.pinHash.slice(0, 128);
    if (Array.isArray(updates.preferredGenres)) {
      clean.preferredGenres = updates.preferredGenres.slice(0, 10).map((g) => g.slice(0, 40));
    }
    if (typeof updates.autoplayNext === 'boolean') clean.autoplayNext = updates.autoplayNext;
    if (typeof updates.subtitlesDefault === 'boolean') clean.subtitlesDefault = updates.subtitlesDefault;

    await updateDoc(doc(db, 'users', cleanUid, 'profiles', cleanPid), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteUserProfile(uid: string, profileId: string): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const path = `users/${cleanUid}/profiles/${cleanPid}`;
  try {
    await deleteDoc(doc(db, 'users', cleanUid, 'profiles', cleanPid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Profile-Scoped Watchlist
// -----------------------------------------------------------------------------
export async function listProfileWatchlist(
  uid: string,
  profileId: string
): Promise<WatchlistItem[]> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const path = `users/${cleanUid}/profiles/${cleanPid}/watchlist`;
  try {
    const q = query(
      collection(db, 'users', cleanUid, 'profiles', cleanPid, 'watchlist'),
      where('ownerId', '==', cleanUid),
      orderBy('addedAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as WatchlistItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertWatchlistItem(
  uid: string,
  profileId: string,
  contentId: string,
  options: { collectionTag?: string; isFavorite?: boolean } = {}
): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const cleanCid = assertValidId(contentId, 'content');
  const path = `users/${cleanUid}/profiles/${cleanPid}/watchlist/${cleanCid}`;
  try {
    const ref = doc(db, 'users', cleanUid, 'profiles', cleanPid, 'watchlist', cleanCid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        collectionTag: (options.collectionTag || existing.data().collectionTag || 'Watchlist').slice(0, 40),
        isFavorite: options.isFavorite ?? existing.data().isFavorite ?? false,
      });
    } else {
      await setDoc(ref, {
        ownerId: cleanUid,
        profileId: cleanPid,
        contentId: cleanCid,
        collectionTag: (options.collectionTag || 'Watchlist').slice(0, 40),
        isFavorite: Boolean(options.isFavorite),
        addedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeWatchlistItem(
  uid: string,
  profileId: string,
  contentId: string
): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const cleanCid = assertValidId(contentId, 'content');
  const path = `users/${cleanUid}/profiles/${cleanPid}/watchlist/${cleanCid}`;
  try {
    await deleteDoc(doc(db, 'users', cleanUid, 'profiles', cleanPid, 'watchlist', cleanCid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Profile-Scoped Playback Progress & Watch History
// -----------------------------------------------------------------------------
export async function listProfileProgress(
  uid: string,
  profileId: string
): Promise<PlaybackProgress[]> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const path = `users/${cleanUid}/profiles/${cleanPid}/progress`;
  try {
    const q = query(
      collection(db, 'users', cleanUid, 'profiles', cleanPid, 'progress'),
      where('ownerId', '==', cleanUid),
      orderBy('lastWatchedAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PlaybackProgress);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertPlaybackProgress(
  uid: string,
  profileId: string,
  entry: Omit<PlaybackProgress, 'ownerId' | 'profileId' | 'lastWatchedAt'>
): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const cleanCid = assertValidId(entry.contentId, 'content');
  const path = `users/${cleanUid}/profiles/${cleanPid}/progress/${cleanCid}`;

  try {
    const payload: Record<string, unknown> = {
      ownerId: cleanUid,
      profileId: cleanPid,
      contentId: cleanCid,
      contentType: entry.contentType,
      positionSeconds: Math.max(0, Math.min(86400, Math.round(entry.positionSeconds))),
      durationSeconds: Math.max(1, Math.min(86400, Math.round(entry.durationSeconds))),
      completed: Boolean(entry.completed),
      lastWatchedAt: serverTimestamp(),
    };
    if (typeof entry.seasonNumber === 'number') payload.seasonNumber = entry.seasonNumber;
    if (typeof entry.episodeNumber === 'number') payload.episodeNumber = entry.episodeNumber;
    if (typeof entry.episodeId === 'string') payload.episodeId = entry.episodeId.slice(0, 128);

    await setDoc(doc(db, 'users', cleanUid, 'profiles', cleanPid, 'progress', cleanCid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeProgressEntry(
  uid: string,
  profileId: string,
  contentId: string
): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const cleanCid = assertValidId(contentId, 'content');
  const path = `users/${cleanUid}/profiles/${cleanPid}/progress/${cleanCid}`;
  try {
    await deleteDoc(doc(db, 'users', cleanUid, 'profiles', cleanPid, 'progress', cleanCid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearAllProgressHistory(uid: string, profileId: string): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanPid = assertValidId(profileId, 'profile');
  const path = `users/${cleanUid}/profiles/${cleanPid}/progress`;
  try {
    const items = await listProfileProgress(cleanUid, cleanPid);
    const batch = writeBatch(db);
    items.forEach((item) => {
      batch.delete(doc(db, 'users', cleanUid, 'profiles', cleanPid, 'progress', item.contentId));
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Notifications
// -----------------------------------------------------------------------------
export async function listUserNotifications(uid: string): Promise<UserNotification[]> {
  const cleanUid = assertValidId(uid, 'user');
  const path = `users/${cleanUid}/notifications`;
  try {
    const q = query(
      collection(db, 'users', cleanUid, 'notifications'),
      where('ownerId', '==', cleanUid),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<UserNotification, 'id'>), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function markNotificationRead(uid: string, notificationId: string): Promise<void> {
  const cleanUid = assertValidId(uid, 'user');
  const cleanNid = assertValidId(notificationId, 'notification');
  const path = `users/${cleanUid}/notifications/${cleanNid}`;
  try {
    await updateDoc(doc(db, 'users', cleanUid, 'notifications', cleanNid), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// -----------------------------------------------------------------------------
// Admin Catalog Management (Enforced by Firestore Rules isAdmin())
// -----------------------------------------------------------------------------
export async function listFirestoreCatalogAdmin(): Promise<CatalogTitle[]> {
  const path = 'content';
  try {
    const snap = await getDocs(collection(db, 'content'));
    return snap.docs.map((d) => d.data() as CatalogTitle);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveAdminCatalogTitle(
  actorUid: string,
  actorEmail: string,
  title: Omit<CatalogTitle, 'seasons' | 'awards' | 'regionTags' | 'productionStudio' | 'posterPalette'>
): Promise<void> {
  const cleanId = assertValidId(title.id, 'content');
  const path = `content/${cleanId}`;
  try {
    const ref = doc(db, 'content', cleanId);
    const existing = await getDoc(ref);
    const payload: Record<string, unknown> = {
      id: cleanId,
      slug: title.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 128),
      title: title.title.trim().slice(0, 160),
      synopsis: title.synopsis.trim().slice(0, 2000),
      contentType: title.contentType,
      genres: title.genres.slice(0, 8),
      releaseYear: Number(title.releaseYear),
      maturityRating: title.maturityRating,
      runtimeMinutes: Number(title.runtimeMinutes),
      posterUrl: title.posterUrl.trim().slice(0, 500) || '/src/assets/images/poster_cyber_odyssey_1795954374599.jpg',
      backdropUrl: title.backdropUrl.trim().slice(0, 500) || '/src/assets/images/hero_flagship_scifi_1795954373253.jpg',
      director: title.director.trim().slice(0, 120),
      cast: title.cast.slice(0, 12),
      isFeatured: Boolean(title.isFeatured),
      published: Boolean(title.published),
      ratingScore: Math.max(0, Math.min(10, Number(title.ratingScore))),
      streamRefId: title.streamRefId.trim().slice(0, 128) || 'demo-hls-bipbop',
      updatedAt: serverTimestamp(),
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
    };
    if (title.tagline) payload.tagline = title.tagline.trim().slice(0, 200);
    if (title.trailerUrl) payload.trailerUrl = title.trailerUrl.trim().slice(0, 500);

    await setDoc(ref, payload);

    const logId = `log_${Date.now().toString(36)}`;
    await setDoc(doc(db, 'adminActivity', logId), {
      actorUid,
      actorEmail,
      action: existing.exists() ? `Updated catalog title ${cleanId}` : `Created catalog title ${cleanId}`,
      targetPath: path,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
