import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './providers';
import { AppShell } from '../components/layout/AppShell';
import { PageLoadingScreen } from '../components/ui/Skeletons';

const LandingPage = lazy(() => import('../features/landing/LandingPage'));
const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const RegisterPage = lazy(() => import('../features/auth/RegisterPage'));
const RecoverPage = lazy(() => import('../features/auth/RecoverPage'));
const OnboardingPage = lazy(() => import('../features/onboarding/OnboardingPage'));
const ProfilesPage = lazy(() => import('../features/profiles/ProfilesPage'));
const HomePage = lazy(() => import('../features/home/HomePage'));
const DiscoverPage = lazy(() => import('../features/discovery/DiscoverPage'));
const SearchPage = lazy(() => import('../features/search/SearchPage'));
const MoviesPage = lazy(() => import('../features/movies/MoviesPage'));
const SeriesCatalogPage = lazy(() => import('../features/series/SeriesCatalogPage'));
const CategoriesPage = lazy(() => import('../features/discovery/CategoriesPage'));
const TitleDetailPage = lazy(() => import('../features/content/TitleDetailPage'));
const SeriesDetailPage = lazy(() => import('../features/series/SeriesDetailPage'));
const SeasonDetailPage = lazy(() => import('../features/series/SeasonDetailPage'));
const WatchPage = lazy(() => import('../features/playback/WatchPage'));
const MyListPage = lazy(() => import('../features/watchlist/MyListPage'));
const ContinueWatchingPage = lazy(() => import('../features/history/ContinueWatchingPage'));
const WatchHistoryPage = lazy(() => import('../features/history/WatchHistoryPage'));
const ProfileSettingsPage = lazy(() => import('../features/settings/ProfileSettingsPage'));
const AccountSettingsPage = lazy(() => import('../features/settings/AccountSettingsPage'));
const SubscriptionPage = lazy(() => import('../features/subscriptions/SubscriptionPage'));
const ParentalControlsPage = lazy(() => import('../features/settings/ParentalControlsPage'));
const NotificationsPage = lazy(() => import('../features/settings/NotificationsPage'));
const AdminPage = lazy(() => import('../features/admin/AdminPage'));
const NotFoundPage = lazy(() => import('../features/feedback/NotFoundPage'));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { authReady, firebaseUser, isDemoMode } = useApp();
  if (!authReady) return <PageLoadingScreen />;
  if (!firebaseUser && !isDemoMode) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { authReady, firebaseUser, isAdmin } = useApp();
  if (!authReady) return <PageLoadingScreen />;
  if (!firebaseUser) return <Navigate to="/login" replace />;
  if (!isAdmin) return <AdminPage />;
  return <>{children}</>;
}

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoadingScreen />}>
      <Routes>
        {/* Standalone Shell-Free Entry & Auth Screens */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/recover" element={<RecoverPage />} />
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        {/* Application Shell Routes */}
        <Route
          path="/browse"
          element={
            <AppShell>
              <HomePage />
            </AppShell>
          }
        />
        <Route
          path="/discover"
          element={
            <AppShell>
              <DiscoverPage />
            </AppShell>
          }
        />
        <Route
          path="/search"
          element={
            <AppShell>
              <SearchPage />
            </AppShell>
          }
        />
        <Route
          path="/movies"
          element={
            <AppShell>
              <MoviesPage />
            </AppShell>
          }
        />
        <Route
          path="/series"
          element={
            <AppShell>
              <SeriesCatalogPage />
            </AppShell>
          }
        />
        <Route
          path="/categories"
          element={
            <AppShell>
              <CategoriesPage />
            </AppShell>
          }
        />
        <Route
          path="/categories/:genre"
          element={
            <AppShell>
              <CategoriesPage />
            </AppShell>
          }
        />
        <Route
          path="/title/:id"
          element={
            <AppShell>
              <TitleDetailPage />
            </AppShell>
          }
        />
        <Route
          path="/series/:id"
          element={
            <AppShell>
              <SeriesDetailPage />
            </AppShell>
          }
        />
        <Route
          path="/series/:id/season/:seasonNumber"
          element={
            <AppShell>
              <SeasonDetailPage />
            </AppShell>
          }
        />
        <Route
          path="/watch/:id"
          element={
            <AppShell>
              <WatchPage />
            </AppShell>
          }
        />
        <Route
          path="/profiles"
          element={
            <ProtectedRoute>
              <AppShell>
                <ProfilesPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-list"
          element={
            <ProtectedRoute>
              <AppShell>
                <MyListPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/continue-watching"
          element={
            <ProtectedRoute>
              <AppShell>
                <ContinueWatchingPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <AppShell>
                <WatchHistoryPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile-settings"
          element={
            <ProtectedRoute>
              <AppShell>
                <ProfileSettingsPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <AppShell>
                <AccountSettingsPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/subscription"
          element={
            <AppShell>
              <SubscriptionPage />
            </AppShell>
          }
        />
        <Route
          path="/parental-controls"
          element={
            <ProtectedRoute>
              <AppShell>
                <ParentalControlsPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <AppShell>
                <NotificationsPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AppShell>
                <AdminPage />
              </AppShell>
            </AdminRoute>
          }
        />
        <Route
          path="*"
          element={
            <AppShell>
              <NotFoundPage />
            </AppShell>
          }
        />
      </Routes>
    </Suspense>
  );
}
