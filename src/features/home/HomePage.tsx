import { useMemo, useState } from 'react';
import { Check, Info, Play, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { buildRecommendations } from '../../services/recommendations/engine';
import { MediaImage } from '../../components/media/MediaImage';
import { ContentCarousel } from '../../components/media/ContentCarousel';

export default function HomePage() {
  const {
    visibleCatalog,
    collections,
    activeProfile,
    watchlist,
    progress,
    toggleWatchlist,
    personalizationEnabled,
  } = useApp();
  const navigate = useNavigate();

  const featuredPool = useMemo(() => {
    const featured = visibleCatalog.filter((c) => c.isFeatured);
    return featured.length > 0 ? featured : visibleCatalog.slice(0, 3);
  }, [visibleCatalog]);

  const [heroIndex, setHeroIndex] = useState(0);
  const hero = featuredPool[heroIndex % Math.max(1, featuredPool.length)] || visibleCatalog[0];

  const progressMap = useMemo(
    () => new Map(progress.map((p) => [p.contentId, p])),
    [progress]
  );

  const continueWatchingItems = useMemo(() => {
    const byId = new Map(visibleCatalog.map((c) => [c.id, c]));
    return progress
      .filter((p) => !p.completed && p.positionSeconds > 0)
      .map((p) => byId.get(p.contentId))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [progress, visibleCatalog]);

  const recommendations = useMemo(
    () =>
      buildRecommendations({
        catalog: visibleCatalog,
        profile: activeProfile,
        progress,
        watchlist,
        personalizationEnabled,
      }),
    [activeProfile, personalizationEnabled, progress, visibleCatalog, watchlist]
  );

  const moviesList = useMemo(
    () => visibleCatalog.filter((c) => c.contentType === 'movie'),
    [visibleCatalog]
  );
  const seriesList = useMemo(
    () => visibleCatalog.filter((c) => c.contentType === 'series'),
    [visibleCatalog]
  );

  if (!hero) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-16 text-center space-y-3">
        <h1 className="font-display text-2xl font-semibold">No titles available under current maturity ceiling</h1>
        <p className="text-sm text-[#A1A1AA]">
          Adjust profile maturity settings or switch profiles to view restricted titles.
        </p>
        <Link
          to="/profiles"
          className="inline-block px-4 py-2 rounded-lg bg-[#E11D48] text-white text-sm font-medium"
        >
          Switch Profile
        </Link>
      </div>
    );
  }

  const inWatchlist = watchlist.some((w) => w.contentId === hero.id);
  const heroDetailPath = hero.contentType === 'series' ? `/series/${hero.id}` : `/title/${hero.id}`;

  return (
    <div className="space-y-12 pb-10">
      {/* Cinematic Hero Showcase */}
      <section className="relative min-h-[70vh] sm:min-h-[76vh] flex items-end px-4 sm:px-8 lg:px-12 pb-12 pt-20 overflow-hidden">
        <div className="absolute inset-0">
          <MediaImage
            src={hero.backdropUrl}
            alt={`${hero.title} featured backdrop`}
            title={hero.title}
            variant="backdrop"
            palette={hero.posterPalette}
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/55 to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/90 via-[#09090B]/45 to-transparent" />
        </div>

        <div className="relative z-10 w-full flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#D4AF37] tabular-nums">
              Featured Premiere · {hero.genres.slice(0, 2).join(' · ')} · {hero.releaseYear} · {hero.maturityRating} ·{' '}
              {hero.contentType === 'series'
                ? `${hero.seasons?.length || 1} Seasons`
                : `${hero.runtimeMinutes} min`}
            </p>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.06]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
            >
              {hero.title}
            </h1>

            <p className="text-sm sm:text-base text-[#D4D4D8] leading-relaxed max-w-xl">
              {hero.synopsis}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(`/watch/${hero.id}`)}
                className="px-6 py-3 rounded-lg bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" /> Play
              </button>

              <Link
                to={heroDetailPath}
                className="px-5 py-3 rounded-lg bg-white/12 border border-white/15 text-white text-sm font-medium hover:bg-white/20 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Info className="w-4 h-4" /> More Information
              </Link>

              <button
                type="button"
                onClick={() => toggleWatchlist(hero.id)}
                className="px-4 py-3 rounded-lg bg-black/50 border border-white/15 text-white text-sm font-medium hover:bg-white/10 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                {inWatchlist ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" /> In My List
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> My List
                  </>
                )}
              </button>
            </div>
          </div>

          {featuredPool.length > 1 && (
            <div className="flex items-center gap-2 shrink-0" aria-label="Featured title selector">
              {featuredPool.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setHeroIndex(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    idx === heroIndex % featuredPool.length
                      ? 'bg-white text-black border-white'
                      : 'bg-black/50 text-[#D4D4D8] border-white/15 hover:border-white/40'
                  }`}
                >
                  {item.title}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Full-Width Edge-to-Edge Content Rows */}
      <div className="w-full space-y-12">
        {continueWatchingItems.length > 0 && (
          <ContentCarousel
            title="Continue Watching"
            subtitle="Resume right where you left off"
            items={continueWatchingItems}
            progressMap={progressMap}
            layout="landscape"
            seeAllHref="/continue-watching"
          />
        )}

        <ContentCarousel
          title={recommendations.isPersonalized ? 'Recommended for You' : 'Editor’s Selections'}
          subtitle={recommendations.basisLabel}
          items={recommendations.titles}
          progressMap={progressMap}
          seeAllHref="/discover"
        />

        {collections.map((collection) => {
          const items = collection.contentIds
            .map((id) => visibleCatalog.find((c) => c.id === id))
            .filter((item): item is NonNullable<typeof item> => Boolean(item));
          if (items.length === 0) return null;

          return (
            <ContentCarousel
              key={collection.id}
              title={collection.title}
              subtitle={collection.description}
              items={items}
              progressMap={progressMap}
              seeAllHref="/discover"
            />
          );
        })}

        <ContentCarousel
          title="Popular Feature Films"
          items={moviesList}
          progressMap={progressMap}
          seeAllHref="/movies"
        />

        <ContentCarousel
          title="Acclaimed Series"
          items={seriesList}
          progressMap={progressMap}
          seeAllHref="/series"
        />
      </div>
    </div>
  );
}
