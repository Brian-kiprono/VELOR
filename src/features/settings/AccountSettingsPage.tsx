import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';

export default function AccountSettingsPage() {
  const {
    account,
    firebaseUser,
    isDemoMode,
    readiness,
    updateAccountName,
    deleteAccount,
    notify,
  } = useApp();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(account?.displayName || '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    await updateAccountName(displayName);
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteAccount();
      navigate('/');
    } catch {
      notify(
        'Sensitive operation requires recent authentication. Sign out and back in before deleting your account.',
        'warning'
      );
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Account & Integrations</h1>
          <p className="text-sm text-[#A1A1AA]">
            Manage membership details, security posture, and connected backend providers.
          </p>
        </div>
        <Link
          to="/subscription"
          className="px-4 py-2 rounded-lg bg-white/10 text-xs font-medium text-white hover:bg-white/15 whitespace-nowrap"
        >
          Manage Subscription
        </Link>
      </div>

      {/* Account Overview */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-[#121216] border border-white/10 p-6 sm:p-8 space-y-5"
      >
        <h2 className="font-display text-lg font-semibold">Account Identity</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1.5">
            <label htmlFor="acc-name" className="block text-xs font-medium text-[#D4D4D8]">
              Display Name
            </label>
            <input
              id="acc-name"
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={isDemoMode}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-white disabled:opacity-50"
            />
          </div>
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#D4D4D8]">Account Email</span>
            <p className="px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/8 text-[#A1A1AA] truncate">
              {firebaseUser?.email || account?.email || 'Not signed in'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#A1A1AA] pt-2 border-t border-white/8">
          <span>
            Verification:{' '}
            <strong className="text-white">
              {firebaseUser?.emailVerified
                ? 'Verified'
                : isDemoMode
                  ? 'Demo Session (Local)'
                  : 'Unverified'}
            </strong>
          </span>
          {!isDemoMode && firebaseUser && (
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#E11D48] text-white font-medium hover:bg-[#BE123C] cursor-pointer"
            >
              Update Account
            </button>
          )}
        </div>
      </form>

      {/* Honest Provider Readiness Matrix */}
      <div className="rounded-2xl bg-[#121216] border border-white/10 p-6 sm:p-8 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold">External Service Readiness</h2>
          <p className="text-xs text-[#A1A1AA]">
            Live server-reported integration status. Unconfigured providers operate in explicit development mode.
          </p>
        </div>

        {readiness && (
          <div className="divide-y divide-white/8 border-y border-white/8 text-sm">
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#D4D4D8]">Firebase Auth & Cloud Firestore</span>
              <span className={readiness.firebaseConfigured ? 'text-emerald-400' : 'text-amber-400'}>
                {readiness.firebaseConfigured ? 'Configured & Active' : 'Not Configured'}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#D4D4D8]">Firebase App Check (reCAPTCHA v3)</span>
              <span className={readiness.appCheckConfigured ? 'text-emerald-400' : 'text-[#A1A1AA]'}>
                {readiness.appCheckConfigured ? 'Active' : 'Optional (Set VITE_FIREBASE_APP_CHECK_SITE_KEY)'}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#D4D4D8]">Video Streaming Provider</span>
              <span className="text-[#D4D4D8]">
                {readiness.videoProviderMode === 'demo'
                  ? 'Demo Mode (Public Sample Streams)'
                  : `${readiness.videoProviderMode} (${readiness.videoProviderReady ? 'Ready' : 'Credentials Missing'})`}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#D4D4D8]">External Metadata Adapter (TMDB)</span>
              <span className={readiness.tmdbConfigured ? 'text-emerald-400' : 'text-[#A1A1AA]'}>
                {readiness.tmdbConfigured ? 'Configured' : 'Unconfigured (Set TMDB_API_KEY)'}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-[#D4D4D8]">Billing Adapter (Stripe Hosted Checkout)</span>
              <span className={readiness.stripeConfigured ? 'text-emerald-400' : 'text-[#A1A1AA]'}>
                {readiness.stripeConfigured ? 'Configured' : 'Development Mode (Set STRIPE_SECRET_KEY)'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Account Deletion Workflow */}
      {firebaseUser && !isDemoMode && (
        <div className="rounded-2xl bg-[#121216] border border-rose-500/20 p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-lg font-semibold text-rose-400">Delete Account</h2>
          <p className="text-sm text-[#A1A1AA]">
            Permanently remove your Firebase Authentication account. This action cannot be undone.
          </p>
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="px-4 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs font-medium text-rose-300 hover:bg-rose-500/25 cursor-pointer"
            >
              Request Account Deletion
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 cursor-pointer"
              >
                Confirm Permanent Deletion
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 rounded-lg bg-white/5 text-xs text-[#A1A1AA] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
