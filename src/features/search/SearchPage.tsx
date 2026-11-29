import { useEffect, useState } from 'react';
import { Search as SearchIcon, X } from 'lucide-react';
import { useApp } from '../../app/providers';
import { searchCatalogApi } from '../../services/api/client';
import type { CatalogTitle } from '../../types/domain';
import { ContentCard } from '../../components/media/ContentCard';
import { CatalogRowSkeleton } from '../../components/ui/Skeletons';

const POPULAR_TERMS = ['Meridian', 'Sci-Fi', 'Thriller', 'Alpine', 'Animation', 'Vienna'];

export default function SearchPage() {
  const { activeProfile, progress, visibleCatalog } = useApp();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [includeExternal, setIncludeExternal] = useState(false);

  const [results, setResults] = useState<CatalogTitle[]>([]);
  const [externalMeta, setExternalMeta] = useState<{
    configured: boolean;
    results: Array<{
      externalId: number;
      title: string;
      mediaType: 'movie' | 'tv';
      releaseDate: string;
      overview: string;
      voteAverage: number;
    }>;
    note: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maturityLimit = activeProfile?.maturityLimit || 'TV-MA';
  const progressMap = new Map(progress.map((p) => [p.contentId, p]));

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const clean = query.trim();
      setDebounced(clean);
      if (clean.length >= 2) {
        setRecentSearches((prev) => [clean, ...prev.filter((x) => x !== clean)].slice(0, 6));
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    searchCatalogApi({
      q: debounced || undefined,
      maturityLimit,
      includeExternal: includeExternal && debounced.length >= 2,
      limit: 24,
    })
      .then((res) => {
        if (cancelled) return;
        setResults(res.items);
        setExternalMeta(res.externalMetadata);
      })
      .catch(() => {
        if (cancelled) return;
        const needle = debounced.toLowerCase();
        const fallback = needle
          ? visibleCatalog.filter(
              (item) =>
                item.title.toLowerCase().includes(needle) ||
                item.synopsis.toLowerCase().includes(needle) ||
                item.director.toLowerCase().includes(needle) ||
                item.genres.some((g) => g.toLowerCase().includes(needle)) ||
                item.cast.some((c) => c.toLowerCase().includes(needle))
            )
          : visibleCatalog;
        setResults(fallback);
        setError(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debounced, includeExternal, maturityLimit, visibleCatalog]);

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="max-w-3xl space-y-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Search Catalog</h1>
        <div className="relative">
          <SearchIcon className="w-5 h-5 text-[#A1A1AA] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, directors, cast, or genres..."
            aria-label="Search VELOR catalog"
            className="w-full pl-12 pr-11 py-3.5 rounded-xl bg-[#121216] border border-white/12 text-base text-white placeholder:text-[#71717A] focus:border-[#E11D48] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#71717A]">Popular:</span>
            {POPULAR_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-[#D4D4D8] cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-[#A1A1AA] cursor-pointer">
            <input
              type="checkbox"
              checked={includeExternal}
              onChange={(e) => setIncludeExternal(e.target.checked)}
              className="accent-[#E11D48]"
            />
            <span>Query external metadata adapter (TMDB)</span>
          </label>
        </div>

        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
            <span>Recent:</span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="underline underline-offset-2 hover:text-white cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <CatalogRowSkeleton />
      ) : error ? (
        <div className="p-6 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
          {error}
        </div>
      ) : results.length === 0 ? (
        <div className="py-16 text-center space-y-2 bg-[#121216] border border-white/8 rounded-2xl">
          <p className="font-display text-lg font-medium text-white">
            No catalog titles match &ldquo;{debounced}&rdquo;
          </p>
          <p className="text-sm text-[#A1A1AA]">
            Results respect your active profile maturity ceiling ({maturityLimit}).
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-[#A1A1AA] tabular-nums">
            {results.length} catalog title{results.length === 1 ? '' : 's'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4">
            {results.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                progressEntry={progressMap.get(item.id)}
              />
            ))}
          </div>
        </div>
      )}

      {externalMeta && (
        <div className="p-6 rounded-2xl bg-[#121216] border border-white/10 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold">External Metadata Adapter (TMDB)</h2>
            <p className="text-xs text-[#A1A1AA]">{externalMeta.note}</p>
          </div>
          {externalMeta.results.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {externalMeta.results.map((ext) => (
                <div
                  key={ext.externalId}
                  className="p-4 rounded-xl bg-[#09090B] border border-white/8 space-y-1.5"
                >
                  <p className="text-xs text-[#D4AF37] uppercase">
                    {ext.mediaType} · {ext.releaseDate || 'N/A'}
                  </p>
                  <p className="font-medium text-sm text-white truncate">{ext.title}</p>
                  <p className="text-xs text-[#A1A1AA] line-clamp-3">{ext.overview}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
