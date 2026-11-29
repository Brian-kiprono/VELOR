import { useState } from 'react';
import { Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { MATURITY_ORDER } from '../../config/brand';
import type { MaturityRating } from '../../types/domain';

export default function ParentalControlsPage() {
  const { activeProfile, editProfile } = useApp();

  const [isRestricted, setIsRestricted] = useState(activeProfile?.isRestricted ?? false);
  const [maturityLimit, setMaturityLimit] = useState<MaturityRating>(
    activeProfile?.maturityLimit || 'TV-MA'
  );
  const [pinEnabled, setPinEnabled] = useState(activeProfile?.pinEnabled ?? false);
  const [newPin, setNewPin] = useState('');
  const [saving, setSaving] = useState(false);

  if (!activeProfile) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold">Select a profile first</h1>
        <Link to="/profiles" className="inline-block px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm">
          Open Profiles
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await editProfile(activeProfile.id, {
        isRestricted,
        maturityLimit: isRestricted && !['G', 'PG', 'PG-13'].includes(maturityLimit) ? 'PG' : maturityLimit,
        pinEnabled,
        ...(newPin.trim().length >= 4 ? { pin: newPin.trim() } : {}),
      });
      setNewPin('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="space-y-1 border-b border-white/8 pb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Parental Controls</h1>
        <p className="text-sm text-[#A1A1AA]">
          Configure server-enforced maturity ceilings and PIN locks for profile {activeProfile.name}.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-[#121216] border border-white/10 flex items-start gap-3 text-xs text-[#A1A1AA]">
        <Shield className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Maturity ceilings are enforced on both catalog search APIs and playback authorization endpoints. Note: profile maturity controls filter catalog titles by rating and do not constitute formal regulatory age-verification checks.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-[#121216] border border-white/10 p-6 sm:p-8 space-y-6"
      >
        <label className="flex items-center justify-between cursor-pointer pb-4 border-b border-white/8">
          <div>
            <p className="text-sm font-medium text-white">Supervised / Kids Mode</p>
            <p className="text-xs text-[#A1A1AA]">
              Restricts browsing and playback to G / PG / PG-13 titles.
            </p>
          </div>
          <input
            type="checkbox"
            checked={isRestricted}
            onChange={(e) => {
              const checked = e.target.checked;
              setIsRestricted(checked);
              if (checked && !['G', 'PG', 'PG-13'].includes(maturityLimit)) {
                setMaturityLimit('PG');
              }
            }}
            className="w-4 h-4 accent-[#E11D48]"
          />
        </label>

        <div className="space-y-2">
          <label htmlFor="pc-limit" className="block text-xs font-medium text-[#D4D4D8]">
            Maximum Allowed Maturity Rating
          </label>
          <select
            id="pc-limit"
            value={maturityLimit}
            onChange={(e) => setMaturityLimit(e.target.value as MaturityRating)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
          >
            {MATURITY_ORDER.filter((r) =>
              isRestricted ? ['G', 'PG', 'PG-13'].includes(r) : true
            ).map((rating) => (
              <option key={rating} value={rating}>
                Up to {rating}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-4 pt-4 border-t border-white/8">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Require Profile PIN</p>
              <p className="text-xs text-[#A1A1AA]">
                Prompt for a SHA-256 hashed PIN when switching into this profile.
              </p>
            </div>
            <input
              type="checkbox"
              checked={pinEnabled}
              onChange={(e) => setPinEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#E11D48]"
            />
          </label>

          {pinEnabled && (
            <div className="space-y-1.5">
              <label htmlFor="pc-pin" className="block text-xs font-medium text-[#D4D4D8]">
                Set or Update PIN (4–8 digits)
              </label>
              <input
                id="pc-pin"
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder={activeProfile.pinHash ? 'Enter new PIN to replace existing' : 'Enter 4-digit PIN'}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Apply Restrictions'}
          </button>
        </div>
      </form>
    </div>
  );
}
