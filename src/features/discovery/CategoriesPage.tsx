import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { GENRES } from '../../config/brand';
import { useApp } from '../../app/providers';
import { ContentCard } from '../../components/media/ContentCard';

export default function CategoriesPage() {
  const { genre: routeGenre } = useParams();
  const { visibleCatalog, progress } = useApp();
  const [selectedGenre, setSelectedGenre] = useState<string>(routeGenre || 'All');

  useEffect(() => {
    setSelectedGenre(routeGenre || 'All');
  }, [routeGenre]);

  const progressMap = useMemo(
    () => new Map(progress.map((p) => [p.contentId, p])),
    [progress]
  );

  const filtered = useMemo(() => {
    if (selectedGenre === 'All') return visibleCatalog;
    const exact = visibleCatalog.filter((item) =>
      item.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
    );
    return exact.length > 0 ? exact : visibleCatalog;
  }, [selectedGenre, visibleCatalog]);

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="space-y-4 border-b border-white/8 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Categories & Genres</h1>
          <p className="text-sm text-[#A1A1AA]">
            Explore titles grouped by thematic discipline across the full VELOR library.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', ...GENRES].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setSelectedGenre(g)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                selectedGenre.toLowerCase() === g.toLowerCase()
                  ? 'bg-[#E11D48] border-[#E11D48] text-white'
                  : 'bg-[#121216] border-white/10 text-[#A1A1AA] hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
        {filtered.map((item) => (
          <ContentCard key={item.id} item={item} progressEntry={progressMap.get(item.id)} />
        ))}
      </div>
    </div>
  );
}
