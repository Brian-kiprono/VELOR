import { useState } from 'react';
import { Lock, Plus, Shield, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { MATURITY_ORDER, PROFILE_AVATARS } from '../../config/brand';
import type { MaturityRating, UserProfile } from '../../types/domain';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar';

export default function ProfilesPage() {
  const {
    profiles,
    activeProfile,
    selectProfile,
    createProfile,
    removeProfile,
  } = useApp();
  const navigate = useNavigate();

  const [manageMode, setManageMode] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [pinTarget, setPinTarget] = useState<UserProfile | null>(null);
  const [pinInput, setPinInput] = useState('');

  // Create form state
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState<string>(PROFILE_AVATARS[0].key);
  const [newRestricted, setNewRestricted] = useState(false);
  const [newLimit, setNewLimit] = useState<MaturityRating>('TV-MA');
  const [newPin, setNewPin] = useState('');

  const handleSelect = async (profile: UserProfile) => {
    if (manageMode) return;
    if (profile.pinEnabled) {
      setPinTarget(profile);
      setPinInput('');
      return;
    }
    const ok = await selectProfile(profile.id);
    if (ok) navigate('/browse');
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTarget) return;
    const ok = await selectProfile(pinTarget.id, pinInput);
    if (ok) {
      setPinTarget(null);
      navigate('/browse');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = await createProfile({
      name: newName,
      avatarKey: newAvatar,
      isRestricted: newRestricted,
      maturityLimit: newRestricted ? 'PG' : newLimit,
      pinEnabled: newPin.trim().length >= 4,
      pin: newPin.trim().length >= 4 ? newPin.trim() : undefined,
    });
    setShowCreate(false);
    setNewName('');
    setNewPin('');
    await selectProfile(created.id, newPin.trim() || undefined);
    navigate('/browse');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Who is watching?</h1>
          <p className="text-sm text-[#A1A1AA]">
            Each profile maintains isolated watchlists, viewing history, and parental maturity ceilings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setManageMode((v) => !v)}
          className="px-4 py-2 rounded-lg bg-[#121216] border border-white/12 text-sm font-medium text-white hover:bg-[#1A1A20] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {manageMode ? 'Done Managing' : 'Manage Profiles'}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
        {profiles.map((profile) => {
          const isCurrent = activeProfile?.id === profile.id;
          return (
            <div
              key={profile.id}
              className={`rounded-2xl bg-[#121216] border p-5 flex flex-col items-center text-center gap-3 transition-colors ${
                isCurrent ? 'border-[#E11D48]/60' : 'border-white/8 hover:border-white/25'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelect(profile)}
                className="flex flex-col items-center gap-3 w-full cursor-pointer"
              >
                <ProfileAvatar avatarKey={profile.avatarKey} name={profile.name} size="lg" />
                <div className="space-y-1 w-full">
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="font-display font-semibold text-white truncate">
                      {profile.name}
                    </span>
                    {profile.pinEnabled && (
                      <Lock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-label="PIN protected" />
                    )}
                  </div>
                  <p className="text-xs text-[#A1A1AA]">
                    {profile.isRestricted ? `Supervised · ${profile.maturityLimit}` : `Max ${profile.maturityLimit}`}
                  </p>
                </div>
              </button>

              {manageMode && (
                <div className="flex items-center gap-2 pt-2 border-t border-white/8 w-full justify-center">
                  <button
                    type="button"
                    onClick={() => navigate('/profile-settings')}
                    className="text-xs text-[#D4D4D8] hover:text-white px-2 py-1 rounded bg-white/5 cursor-pointer"
                  >
                    Edit
                  </button>
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeProfile(profile.id)}
                      className="text-xs text-rose-400 hover:text-rose-300 px-2 py-1 rounded bg-rose-500/10 cursor-pointer inline-flex items-center gap-1"
                      aria-label={`Delete ${profile.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {profiles.length < 5 && (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="rounded-2xl bg-[#09090B] border border-dashed border-white/15 hover:border-white/35 p-5 flex flex-col items-center justify-center gap-3 text-[#A1A1AA] hover:text-white transition-colors cursor-pointer min-h-[180px]"
          >
            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
              <Plus className="w-6 h-6" />
            </div>
            <span className="text-sm font-medium">Add Profile</span>
          </button>
        )}
      </div>

      {/* PIN Entry Modal */}
      {pinTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handlePinSubmit}
            className="max-w-sm w-full bg-[#121216] border border-white/12 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-white">
              <Shield className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="font-display text-lg font-semibold">
                Enter PIN for {pinTarget.name}
              </h2>
            </div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="4-digit PIN"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-white text-center tracking-[0.4em] font-mono"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinTarget(null)}
                className="px-4 py-2 text-xs rounded-lg bg-white/5 text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#E11D48] text-white hover:bg-[#BE123C] cursor-pointer"
              >
                Unlock Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Profile Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="max-w-md w-full bg-[#121216] border border-white/12 rounded-2xl p-6 space-y-5"
          >
            <h2 className="font-display text-xl font-semibold">Create Viewing Profile</h2>

            <div className="space-y-1.5">
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#D4D4D8]">
                Profile Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                maxLength={40}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Jordan"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#D4D4D8]">Avatar Emblem</span>
              <div className="flex flex-wrap gap-2.5">
                {PROFILE_AVATARS.map((av) => (
                  <button
                    key={av.key}
                    type="button"
                    onClick={() => setNewAvatar(av.key)}
                    className={`p-1 rounded-xl border cursor-pointer ${
                      newAvatar === av.key ? 'border-[#E11D48]' : 'border-transparent'
                    }`}
                  >
                    <ProfileAvatar avatarKey={av.key} name={newName || 'V'} size="md" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between py-2 border-y border-white/8">
              <div>
                <p className="text-sm font-medium text-white">Supervised / Kids Profile</p>
                <p className="text-xs text-[#A1A1AA]">Restricts catalog to G / PG titles</p>
              </div>
              <input
                type="checkbox"
                checked={newRestricted}
                onChange={(e) => setNewRestricted(e.target.checked)}
                className="w-4 h-4 accent-[#E11D48]"
              />
            </div>

            {!newRestricted && (
              <div className="space-y-1.5">
                <label htmlFor="prof-limit" className="block text-xs font-medium text-[#D4D4D8]">
                  Maturity Ceiling
                </label>
                <select
                  id="prof-limit"
                  value={newLimit}
                  onChange={(e) => setNewLimit(e.target.value as MaturityRating)}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
                >
                  {MATURITY_ORDER.map((m) => (
                    <option key={m} value={m}>
                      Up to {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="prof-pin" className="block text-xs font-medium text-[#D4D4D8]">
                Optional 4-Digit Lock PIN
              </label>
              <input
                id="prof-pin"
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Leave blank for no PIN"
                className="w-full px-3.5 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-lg bg-white/5 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#E11D48] text-white text-xs font-medium hover:bg-[#BE123C] cursor-pointer"
              >
                Create Profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
