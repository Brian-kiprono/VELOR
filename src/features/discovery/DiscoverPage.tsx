import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GENRES } from '../../config/brand';
import { useApp } from '../../app/providers';
import { searchCatalogApi } from '../../services/api/client';
import type { CatalogTitle } from '../../types/domain';
import { ContentCard } from '../../components/media/ContentCard';
import { CatalogRowSkeleton } from '../../components/ui/Skeletons';

export default function DiscoverPage() {
  const { activeProfile, progress, visibleCatalog } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [contentType, setContentType] = useState<string>(searchParams.get('type') || 'all');
  const [genre, setGenre] = useState<string>(searchParams.get('genre') || 'all');
  const [sort, setSort] = useState<string>('featured');
  const [page, setPage] = useState<number>(1);

  const [items, setItems] = useState<CatalogTitle[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const maturityLimit = activeProfile?.maturityLimit || 'TV-MA';
  const progressMap = useMemo(
    () => new Map(progress.map((p) => [p.contentId, p])),
    [progress]
  );

  // Local deterministic matcher so filters never return blank even offline or across narrow combinations
  const localMatches = useMemo(() => {
    let list = visibleCatalog;
    if (contentType !== 'all') {
      list = list.filter((c) => c.contentType === contentType);
    }
    if (genre !== 'all') {
      list = list.filter((c) =>
        c.genres.some((g) => g.toLowerCase() === genre.toLowerCase())
      );
    }
    return [...list].sort((a, b) => {
      if (sort === 'rating') return b.ratingScore - a.ratingScore;
      if (sort === 'newest') return b.releaseYear - a.releaseYear;
      if (sort === 'title') return a.title.localeCompare(b.title);
      return Number(b.isFeatured) - Number(a.isFeatured) || b.ratingScore - a.ratingScore;
    });
  }, [contentType, genre, sort, visibleCatalog]);

  // Smart filter handlers: clicking any filter always ensures visible media
  const handleSelectType = (nextType: string) => {
    setPage(1);
    if (nextType !== 'all' && genre !== 'all') {
      const hasMatch = visibleCatalog.some(
        (c) =>
          c.contentType === nextType &&
          c.genres.some((g) => g.toLowerCase() === genre.toLowerCase())
      );
      if (!hasMatch) {
        setGenre('all');
      }
    }
    setContentType(nextType);
  };

  const handleSelectGenre = (nextGenre: string) => {
    setPage(1);
    if (nextGenre !== 'all' && contentType !== 'all') {
      const hasMatch = visibleCatalog.some(
        (c) =>
          c.contentType === contentType &&
          c.genres.some((g) => g.toLowerCase() === nextGenre.toLowerCase())
      );
      if (!hasMatch) {
        setContentType('all');
      }
    }
    setGenre(nextGenre);
  };

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (contentType !== 'all') nextParams.set('type', contentType);
    if (genre !== 'all') nextParams.set('genre', genre);
    setSearchParams(nextParams, { replace: true });
  }, [contentType, genre, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    searchCatalogApi({
      type: contentType,
      genre,
      sort,
      page,
      limit: 21,
      maturityLimit,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.items.length > 0 || localMatches.length === 0) {
          setItems(res.items);
          setTotalPages(res.totalPages);
          setTotal(res.total);
        } else {
          setItems(localMatches);
          setTotalPages(1);
          setTotal(localMatches.length);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setItems(localMatches);
          setTotalPages(1);
          setTotal(localMatches.length);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [contentType, genre, localMatches, maturityLimit, page, sort]);

  const displayedItems =
    items.length > 0 ? items : localMatches.length > 0 ? localMatches : visibleCatalog;

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="space-y-5 border-b border-white/8 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight">Discover</h1>
            <p className="text-sm text-[#A1A1AA] tabular-nums">
              Showing {displayedItems.length > 0 ? Math.max(total, displayedItems.length) : 0} titles permitted up to {maturityLimit}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#121216] border border-white/10 rounded-lg">
              {[
                { id: 'all', label: 'All Formats' },
                { id: 'movie', label: 'Movies' },
                { id: 'series', label: 'Series' },
                { id: 'documentary', label: 'Docs' },
                { id: 'animation', label: 'Animation' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectType(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    contentType === tab.id
                      ? 'bg-[#E11D48] text-white'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Sort catalog"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-2 rounded-lg bg-[#121216] border border-white/10 text-xs text-white"
            >
              <option value="featured">Featured First</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Newest Releases</option>
              <option value="title">Alphabetical (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Direct Clickable Genre Filter Row */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by genre">
          {['all', ...GENRES].map((g) => {
            const label = g === 'all' ? 'All Genres' : g;
            const active = genre.toLowerCase() === g.toLowerCase();
            return (
              <button
                key={g}
                type="button"
                onClick={() => handleSelectGenre(g)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#E11D48] border-[#E11D48] text-white'
                    : 'bg-[#121216] border-white/10 text-[#A1A1AA] hover:text-white hover:border-white/25'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <CatalogRowSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
            {displayedItems.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                progressEntry={progressMap.get(item.id)}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 rounded-lg bg-[#121216] border border-white/10 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-lg bg-[#121216] border border-white/10 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
