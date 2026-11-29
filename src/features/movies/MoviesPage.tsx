import { useMemo, useState } from 'react';
import { GENRES } from '../../config/brand';
import { useApp } from '../../app/providers';
import { ContentCard } from '../../components/media/ContentCard';

export default function MoviesPage() {
  const { visibleCatalog, progress } = useApp();
  const [filter, setFilter] = useState<'all' | 'movie' | 'documentary' | 'animation'>('all');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');

  const progressMap = useMemo(
    () => new Map(progress.map((p) => [p.contentId, p])),
    [progress]
  );

  const nonSeries = useMemo(
    () => visibleCatalog.filter((c) => c.contentType !== 'series'),
    [visibleCatalog]
  );

  const handleFilterClick = (nextFilter: typeof filter) => {
    if (nextFilter !== 'all' && selectedGenre !== 'All') {
      const hasMatch = nonSeries.some(
        (c) =>
          c.contentType === nextFilter &&
          c.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
      );
      if (!hasMatch) setSelectedGenre('All');
    }
    setFilter(nextFilter);
  };

  const handleGenreClick = (nextGenre: string) => {
    if (nextGenre !== 'All' && filter !== 'all') {
      const hasMatch = nonSeries.some(
        (c) =>
          c.contentType === filter &&
          c.genres.some((g) => g.toLowerCase() === nextGenre.toLowerCase())
      );
      if (!hasMatch) setFilter('all');
    }
    setSelectedGenre(nextGenre);
  };

  const items = useMemo(
    () =>
      nonSeries.filter((c) => {
        if (filter !== 'all' && c.contentType !== filter) return false;
        if (
          selectedGenre !== 'All' &&
          !c.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [filter, nonSeries, selectedGenre]
  );

  const displayItems = items.length > 0 ? items : nonSeries;

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="space-y-4 border-b border-white/8 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight">Feature Films</h1>
            <p className="text-sm text-[#A1A1AA]">
              Narrative features, documentary cinema, and animated works.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#121216] border border-white/10 rounded-lg">
            {[
              { id: 'all', label: 'All Films' },
              { id: 'movie', label: 'Narrative' },
              { id: 'documentary', label: 'Documentaries' },
              { id: 'animation', label: 'Animation' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleFilterClick(tab.id as typeof filter)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  filter === tab.id ? 'bg-[#E11D48] text-white' : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', ...GENRES].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => handleGenreClick(g)}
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
        {displayItems.map((item) => (
          <ContentCard key={item.id} item={item} progressEntry={progressMap.get(item.id)} />
        ))}
      </div>
    </div>
  );
}
