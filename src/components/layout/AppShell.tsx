import { useEffect, useState } from 'react';
import {
  Bell,
  Bookmark,
  Compass,
  Film,
  Home,
  Menu,
  Search,
  Settings,
  Shield,
  Tv,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { ProfileAvatar } from '../ui/ProfileAvatar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    firebaseUser,
    isDemoMode,
    isAdmin,
    activeProfile,
    notifications,
    logout,
  } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const isAuthenticated = Boolean(firebaseUser || isDemoMode);

  const navLinks = [
    { to: '/browse', label: 'Home' },
    { to: '/discover', label: 'Discover' },
    { to: '/movies', label: 'Movies' },
    { to: '/series', label: 'Series' },
    { to: '/my-list', label: 'My List' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-[#F4F4F6]">
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
          scrolled
            ? 'bg-[#09090B]/95 backdrop-blur-md border-b border-white/8'
            : 'bg-gradient-to-b from-black/80 via-black/40 to-transparent'
        }`}
      >
        <div className="w-full h-16 px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to={isAuthenticated ? '/browse' : '/'}
            className="flex items-center shrink-0 focus-visible:outline-none"
            aria-label="VELOR Home"
          >
            <img src="/logo.svg" alt="VELOR" className="h-7 w-auto" />
          </Link>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 transition-colors py-1 border-b ${
                    isActive
                      ? 'text-white border-[#E11D48]'
                      : 'text-[#A1A1AA] border-transparent hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Compact Search + Profile / Sign In Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/search')}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
              aria-label="Search catalog"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            {isAuthenticated && (
              <Link
                to="/notifications"
                className="relative w-9 h-9 rounded-lg hidden sm:flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/8 transition-colors"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E11D48]" />
                )}
              </Link>
            )}

            {isAuthenticated && activeProfile ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-white/8 transition-colors cursor-pointer"
                  aria-expanded={profileMenuOpen}
                  aria-label="Open profile and account menu"
                >
                  <ProfileAvatar
                    avatarKey={activeProfile.avatarKey}
                    name={activeProfile.name}
                    size="xs"
                  />
                  <span className="hidden sm:inline text-xs font-medium text-[#F4F4F6] max-w-[96px] truncate">
                    {activeProfile.name}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl bg-[#121216] border border-white/12 shadow-2xl py-2 z-50">
                    <div className="px-4 py-2 border-b border-white/8">
                      <p className="text-sm font-medium text-white truncate">
                        {activeProfile.name}
                      </p>
                      <p className="text-xs text-[#A1A1AA] truncate">
                        {isDemoMode
                          ? 'Demo Workspace · Local'
                          : firebaseUser?.email || 'Verified Member'}
                      </p>
                    </div>
                    <div className="py-1 text-sm">
                      <Link
                        to="/profiles"
                        className="flex items-center gap-2.5 px-4 py-2 text-[#D4D4D8] hover:text-white hover:bg-white/6"
                      >
                        <User className="w-4 h-4" /> Switch Profile
                      </Link>
                      <Link
                        to="/continue-watching"
                        className="flex items-center gap-2.5 px-4 py-2 text-[#D4D4D8] hover:text-white hover:bg-white/6"
                      >
                        <Film className="w-4 h-4" /> Continue Watching
                      </Link>
                      <Link
                        to="/history"
                        className="flex items-center gap-2.5 px-4 py-2 text-[#D4D4D8] hover:text-white hover:bg-white/6"
                      >
                        <Compass className="w-4 h-4" /> Watch History
                      </Link>
                      <Link
                        to="/profile-settings"
                        className="flex items-center gap-2.5 px-4 py-2 text-[#D4D4D8] hover:text-white hover:bg-white/6"
                      >
                        <Settings className="w-4 h-4" /> Profile & Account
                      </Link>
                      <Link
                        to="/parental-controls"
                        className="flex items-center gap-2.5 px-4 py-2 text-[#D4D4D8] hover:text-white hover:bg-white/6"
                      >
                        <Shield className="w-4 h-4" /> Parental Controls
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2.5 px-4 py-2 text-[#E11D48] hover:bg-white/6 font-medium"
                        >
                          <Shield className="w-4 h-4" /> Content Admin
                        </Link>
                      )}
                    </div>
                    <div className="pt-1 border-t border-white/8">
                      <button
                        type="button"
                        onClick={() => logout()}
                        className="w-full text-left px-4 py-2 text-sm text-[#A1A1AA] hover:text-white hover:bg-white/6 cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#E11D48] text-white hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-white/8 cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#121216] border-b border-white/10 px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {[
                ...navLinks,
                { to: '/categories', label: 'Categories' },
                { to: '/continue-watching', label: 'Continue' },
                { to: '/account', label: 'Account' },
                { to: '/subscription', label: 'Plans' },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="px-3 py-2.5 rounded-lg bg-white/5 text-sm font-medium text-[#F4F4F6] hover:bg-white/10"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Demo Workspace Notice Banner (Clear distinction when unauthenticated) */}
      {isDemoMode && (
        <div className="fixed top-16 inset-x-0 z-30 bg-[#1A1A20]/95 border-b border-white/10 px-4 py-1.5 text-center text-xs text-[#D4D4D8]">
          <span>
            Demo Workspace Mode — Local session with authorized sample streams.{' '}
            <Link to="/login" className="text-[#E11D48] font-medium underline underline-offset-2">
              Sign in with Google or Email
            </Link>{' '}
            for Firestore persistence.
          </span>
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${isDemoMode ? 'pt-24' : 'pt-16'} pb-20 lg:pb-8`}>
        {children}
      </main>

      {/* Mobile Bottom Tab Bar (Compact, <=15% height cap) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#09090B]/95 backdrop-blur-md border-t border-white/10 flex items-center justify-around px-2"
        aria-label="Mobile quick navigation"
      >
        <NavLink
          to="/browse"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] px-3 py-1 ${
              isActive ? 'text-white' : 'text-[#A1A1AA]'
            }`
          }
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </NavLink>
        <NavLink
          to="/discover"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] px-3 py-1 ${
              isActive ? 'text-white' : 'text-[#A1A1AA]'
            }`
          }
        >
          <Compass className="w-4 h-4" />
          <span>Discover</span>
        </NavLink>
        <NavLink
          to="/series"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] px-3 py-1 ${
              isActive ? 'text-white' : 'text-[#A1A1AA]'
            }`
          }
        >
          <Tv className="w-4 h-4" />
          <span>Series</span>
        </NavLink>
        <NavLink
          to="/my-list"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-[11px] px-3 py-1 ${
              isActive ? 'text-white' : 'text-[#A1A1AA]'
            }`
          }
        >
          <Bookmark className="w-4 h-4" />
          <span>My List</span>
        </NavLink>
      </nav>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-white/8 bg-[#09090B] py-10 px-4 sm:px-8 lg:px-12 mt-16 mb-14 lg:mb-0">
        <div className="w-full flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <img src="/logo.svg" alt="VELOR" className="h-6 w-auto" />
            <p className="text-xs text-[#A1A1AA]">
              Cinema Without Boundaries · Adaptive Streaming Platform
            </p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#A1A1AA]">
            <Link to="/discover" className="hover:text-white transition-colors">
              Discover
            </Link>
            <Link to="/categories" className="hover:text-white transition-colors">
              Categories
            </Link>
            <Link to="/subscription" className="hover:text-white transition-colors">
              Membership Plans
            </Link>
            <Link to="/parental-controls" className="hover:text-white transition-colors">
              Parental Controls
            </Link>
            <Link to="/account" className="hover:text-white transition-colors">
              Account & Security
            </Link>
          </div>
          <p className="text-xs text-[#71717A]">
            © {new Date().getFullYear()} VELOR Media Architecture
          </p>
        </div>
      </footer>
    </div>
  );
}
