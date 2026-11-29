import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { PROFILE_AVATARS } from '../../config/brand';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar';

export default function ProfileSettingsPage() {
  const {
    activeProfile,
    editProfile,
    personalizationEnabled,
    setPersonalizationEnabled,
  } = useApp();

  const [name, setName] = useState(activeProfile?.name || '');
  const [avatarKey, setAvatarKey] = useState(activeProfile?.avatarKey || PROFILE_AVATARS[0].key);
  const [language, setLanguage] = useState(activeProfile?.language || 'en');
  const [autoplayNext, setAutoplayNext] = useState(activeProfile?.autoplayNext ?? true);
  const [subtitlesDefault, setSubtitlesDefault] = useState(
    activeProfile?.subtitlesDefault ?? false
  );
  const [saving, setSaving] = useState(false);

  if (!activeProfile) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold">No active profile selected</h1>
        <Link to="/profiles" className="inline-block px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm">
          Choose Profile
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await editProfile(activeProfile.id, {
        name,
        avatarKey,
        language,
        autoplayNext,
        subtitlesDefault,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-white/8 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Profile Settings</h1>
          <p className="text-sm text-[#A1A1AA]">
            Customize playback, language, and recommendation privacy for {activeProfile.name}.
          </p>
        </div>
        <Link
          to="/account"
          className="text-xs font-medium text-[#E11D48] hover:underline whitespace-nowrap"
        >
          Account Settings
        </Link>
      </div>

      <form onSubmit={handleSave} className="space-y-6 bg-[#121216] border border-white/10 rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <ProfileAvatar avatarKey={avatarKey} name={name || activeProfile.name} size="lg" />
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#D4D4D8]">Select Profile Emblem</p>
            <div className="flex flex-wrap gap-2">
              {PROFILE_AVATARS.map((av) => (
                <button
                  key={av.key}
                  type="button"
                  onClick={() => setAvatarKey(av.key)}
                  className={`p-1 rounded-xl border cursor-pointer ${
                    avatarKey === av.key ? 'border-[#E11D48]' : 'border-transparent'
                  }`}
                >
                  <ProfileAvatar avatarKey={av.key} name={name || 'V'} size="sm" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ps-name" className="block text-xs font-medium text-[#D4D4D8]">
              Profile Name
            </label>
            <input
              id="ps-name"
              type="text"
              required
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ps-lang" className="block text-xs font-medium text-[#D4D4D8]">
              Preferred Language
            </label>
            <select
              id="ps-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
            >
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
              <option value="ja">日本語</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-white/8 border-y border-white/8">
          <label className="flex items-center justify-between py-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Autoplay Next Episode</p>
              <p className="text-xs text-[#A1A1AA]">
                Offer seamless transition when an episode concludes.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoplayNext}
              onChange={(e) => setAutoplayNext(e.target.checked)}
              className="w-4 h-4 accent-[#E11D48]"
            />
          </label>

          <label className="flex items-center justify-between py-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Default Subtitles / CC</p>
              <p className="text-xs text-[#A1A1AA]">
                Enable closed captions automatically when available.
              </p>
            </div>
            <input
              type="checkbox"
              checked={subtitlesDefault}
              onChange={(e) => setSubtitlesDefault(e.target.checked)}
              className="w-4 h-4 accent-[#E11D48]"
            />
          </label>

          <label className="flex items-center justify-between py-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Personalized Recommendations</p>
              <p className="text-xs text-[#A1A1AA]">
                Use watch history and watchlist genres to order home discovery rows.
              </p>
            </div>
            <input
              type="checkbox"
              checked={personalizationEnabled}
              onChange={(e) => setPersonalizationEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#E11D48]"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          <Link to="/parental-controls" className="text-xs text-[#D4AF37] hover:underline">
            Configure Parental Controls & PIN
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
