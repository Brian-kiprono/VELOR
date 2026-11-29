import { useMemo } from 'react';
import { Check, Heart, Play, Plus, ShieldAlert } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { isMaturityAllowed } from '../../config/brand';
import { getSimilarTitles } from '../../services/recommendations/engine';
import { MediaImage } from '../../components/media/MediaImage';
import { ContentCarousel } from '../../components/media/ContentCarousel';

export default function TitleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    catalog,
    activeProfile,
    watchlist,
    progress,
    toggleWatchlist,
    toggleFavorite,
  } = useApp();

  const item = useMemo(
    () => catalog.find((c) => c.id === id || c.slug === id),
    [catalog, id]
  );

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold">Title unavailable</h1>
        <p className="text-sm text-[#A1A1AA]">
          This title could not be found or has been unpublished from the catalog.
        </p>
        <Link
          to="/browse"
          className="inline-block px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm font-medium"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const maturityLimit = activeProfile?.maturityLimit || 'TV-MA';
  const permitted = isMaturityAllowed(item.maturityRating, maturityLimit);
  const wlEntry = watchlist.find((w) => w.contentId === item.id);
  const progressEntry = progress.find((p) => p.contentId === item.id);
  const canResume = Boolean(progressEntry && !progressEntry.completed && progressEntry.positionSeconds > 10);

  const similar = getSimilarTitles(item, catalog, maturityLimit);
  const progressMap = new Map(progress.map((p) => [p.contentId, p]));

  return (
    <div className="space-y-14 pb-12">
      {/* Backdrop Header */}
      <section className="relative min-h-[62vh] flex items-end px-4 sm:px-8 lg:px-12 pb-12 pt-24 overflow-hidden">
        <div className="absolute inset-0">
          <MediaImage
            src={item.backdropUrl}
            alt={`${item.title} backdrop`}
            title={item.title}
            variant="backdrop"
            palette={item.posterPalette}
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/65 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/60 to-transparent" />
        </div>

        <div className="relative z-10 w-full grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-end">
          <div className="hidden md:block aspect-[2/3] rounded-xl overflow-hidden border border-white/15 bg-[#121216] shadow-2xl">
            <MediaImage
              src={item.posterUrl}
              alt={`${item.title} poster`}
              title={item.title}
              palette={item.posterPalette}
            />
          </div>

          <div className="space-y-4 max-w-2xl">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#D4AF37] tabular-nums">
              {item.contentType} · {item.genres.join(' · ')} · {item.releaseYear} · {item.maturityRating} · {item.runtimeMinutes} min
            </p>
            <h1
              className="font-display font-bold tracking-tight text-white"
              style={{ fontSize: 'clamp(2rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
            >
              {item.title}
            </h1>
            {item.tagline && (
              <p className="text-sm italic text-[#D4D4D8]">{item.tagline}</p>
            )}
            <p className="text-sm sm:text-base text-[#D4D4D8] leading-relaxed">
              {item.synopsis}
            </p>

            {!permitted ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-sm text-amber-200">
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Restricted by Active Profile Maturity Ceiling ({maturityLimit})</p>
                  <p className="text-xs text-amber-300/80 mt-0.5">
                    This title is rated {item.maturityRating}. Switch to an unrestricted profile or update parental controls to watch.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/watch/${item.id}`)}
                  className="px-6 py-3 rounded-lg bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{canResume ? 'Resume Watching' : 'Play'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleWatchlist(item.id)}
                  className="px-5 py-3 rounded-lg bg-white/10 border border-white/15 text-white text-sm font-medium hover:bg-white/15 transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  {wlEntry ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" /> In My List
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" /> Add to My List
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => toggleFavorite(item.id)}
                  className="p-3 rounded-lg bg-white/10 border border-white/15 text-white hover:bg-white/15 transition-colors cursor-pointer"
                  aria-label="Toggle favorite"
                  title="Favorite"
                >
                  <Heart
                    className={`w-4 h-4 ${wlEntry?.isFavorite ? 'fill-[#E11D48] text-[#E11D48]' : ''}`}
                  />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Cast, Crew & Production Metadata */}
      <section className="w-full px-4 sm:px-8 lg:px-12 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-white/8 pt-10">
        <div className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">Director</h2>
          <p className="text-sm text-white">{item.director}</p>
        </div>
        <div className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">Principal Cast</h2>
          <p className="text-sm text-white leading-relaxed">{item.cast.join(', ')}</p>
        </div>
        <div className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
            Production & Recognition
          </h2>
          <p className="text-sm text-white">
            {item.productionStudio || 'VELOR Originals'} · Rating {item.ratingScore.toFixed(1)}/10
          </p>
          {item.awards && item.awards.length > 0 && (
            <p className="text-xs text-[#D4AF37]">{item.awards.join(' · ')}</p>
          )}
        </div>
      </section>

      {similar.length > 0 && (
        <div className="w-full">
          <ContentCarousel
            title="Similar Titles"
            subtitle="Selected by shared genre and tone"
            items={similar}
            progressMap={progressMap}
          />
        </div>
      )}
    </div>
  );
}
