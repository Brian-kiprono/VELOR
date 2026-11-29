import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { ContentCard } from '../../components/media/ContentCard';

export default function MyListPage() {
  const { visibleCatalog, watchlist, progress, activeProfile } = useApp();
  const [tab, setTab] = useState<'all' | 'favorites'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'rating'>('recent');

  const progressMap = useMemo(
    () => new Map(progress.map((p) => [p.contentId, p])),
    [progress]
  );

  const items = useMemo(() => {
    const byId = new Map(visibleCatalog.map((c) => [c.id, c]));
    const filteredWl = watchlist.filter((w) => (tab === 'favorites' ? w.isFavorite : true));
    const resolved = filteredWl
      .map((w) => byId.get(w.contentId))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    if (sortBy === 'title') {
      return [...resolved].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'rating') {
      return [...resolved].sort((a, b) => b.ratingScore - a.ratingScore);
    }
    return resolved;
  }, [sortBy, tab, visibleCatalog, watchlist]);

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/8 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">My List</h1>
          <p className="text-sm text-[#A1A1AA]">
            Saved titles and favorites isolated to profile {activeProfile?.name || 'Active'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#121216] border border-white/10 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                tab === 'all' ? 'bg-[#E11D48] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Watchlist ({watchlist.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('favorites')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                tab === 'favorites' ? 'bg-[#E11D48] text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Favorites ({watchlist.filter((w) => w.isFavorite).length})
            </button>
          </div>

          <select
            aria-label="Sort My List"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 rounded-lg bg-[#121216] border border-white/10 text-xs text-white"
          >
            <option value="recent">Recently Added</option>
            <option value="title">Title (A–Z)</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-[#121216] border border-white/8 rounded-2xl">
          <p className="font-display text-lg font-medium text-white">Your list is empty</p>
          <p className="text-sm text-[#A1A1AA]">
            Save movies, series, or documentaries while browsing to build your queue.
          </p>
          <Link
            to="/discover"
            className="inline-block px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-xs font-medium"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
          {items.map((item) => (
            <ContentCard key={item.id} item={item} progressEntry={progressMap.get(item.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
