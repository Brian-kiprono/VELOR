import { useState } from 'react';
import { Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { GENRES } from '../../config/brand';

export default function OnboardingPage() {
  const { activeProfile, completeOnboarding } = useApp();
  const navigate = useNavigate();

  const [selectedGenres, setSelectedGenres] = useState<string[]>(
    activeProfile?.preferredGenres || ['Sci-Fi', 'Thriller']
  );
  const [saving, setSaving] = useState(false);

  const toggleGenre = (genre: string) => {
    setSelectedGenres((prev) =>
      prev.includes(genre)
        ? prev.filter((g) => g !== genre)
        : prev.length < 6
          ? [...prev, genre]
          : prev
    );
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      await completeOnboarding(selectedGenres);
      navigate('/browse');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F6] flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-[#121216] border border-white/10 rounded-2xl p-8 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#D4AF37]">
            Personalization Setup
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            Tailor your VELOR catalog
          </h1>
          <p className="text-sm text-[#A1A1AA]">
            Select up to six genres you enjoy. Our recommendation engine uses only your explicit selections and viewing activity.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {GENRES.map((genre) => {
            const active = selectedGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                className={`px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E11D48]/15 border-[#E11D48] text-white'
                    : 'bg-[#09090B] border-white/10 text-[#A1A1AA] hover:text-white hover:border-white/25'
                }`}
              >
                <span>{genre}</span>
                {active && <Check className="w-4 h-4 text-[#E11D48]" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-white/8">
          <button
            type="button"
            onClick={() => navigate('/browse')}
            className="text-sm text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            Skip for now
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleFinish}
            className="px-6 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save & Start Watching'}
          </button>
        </div>
      </div>
    </div>
  );
}
