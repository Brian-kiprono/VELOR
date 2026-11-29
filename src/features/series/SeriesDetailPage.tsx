import { useMemo, useState } from 'react';
import { Check, Play, Plus, ShieldAlert } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { isMaturityAllowed } from '../../config/brand';
import { getSimilarTitles } from '../../services/recommendations/engine';
import { MediaImage } from '../../components/media/MediaImage';
import { ContentCarousel } from '../../components/media/ContentCarousel';

export default function SeriesDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { catalog, activeProfile, watchlist, progress, toggleWatchlist } = useApp();

  const series = useMemo(
    () => catalog.find((c) => (c.id === id || c.slug === id) && c.contentType === 'series'),
    [catalog, id]
  );

  const seasons = series?.seasons || [];
  const [selectedSeasonNum, setSelectedSeasonNum] = useState<number>(
    seasons[0]?.seasonNumber || 1
  );

  if (!series) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold">Series unavailable</h1>
        <Link
          to="/series"
          className="inline-block px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm font-medium"
        >
          Browse Series
        </Link>
      </div>
    );
  }

  const activeSeason =
    seasons.find((s) => s.seasonNumber === selectedSeasonNum) || seasons[0];
  const maturityLimit = activeProfile?.maturityLimit || 'TV-MA';
  const permitted = isMaturityAllowed(series.maturityRating, maturityLimit);
  const inWatchlist = watchlist.some((w) => w.contentId === series.id);
  const progressEntry = progress.find((p) => p.contentId === series.id);
  const similar = getSimilarTitles(series, catalog, maturityLimit);
  const progressMap = new Map(progress.map((p) => [p.contentId, p]));

  const primaryEpisodeId =
    progressEntry?.episodeId || activeSeason?.episodes[0]?.id;

  return (
    <div className="space-y-12 pb-12">
      <section className="relative min-h-[58vh] flex items-end px-4 sm:px-8 lg:px-12 pb-12 pt-24 overflow-hidden">
        <div className="absolute inset-0">
          <MediaImage
            src={series.backdropUrl}
            alt={series.title}
            title={series.title}
            variant="backdrop"
            palette={series.posterPalette}
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/65 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/55 to-transparent" />
        </div>

        <div className="relative z-10 w-full space-y-4">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#D4AF37] tabular-nums">
            Series · {series.genres.join(' · ')} · {series.releaseYear} · {series.maturityRating} · {seasons.length} Season{seasons.length > 1 ? 's' : ''}
          </p>
          <h1
            className="font-display font-bold tracking-tight text-white max-w-2xl"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
          >
            {series.title}
          </h1>
          <p className="text-sm sm:text-base text-[#D4D4D8] max-w-2xl leading-relaxed">
            {series.synopsis}
          </p>

          {!permitted ? (
            <div className="max-w-xl p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-sm text-amber-200">
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Blocked by profile maturity ceiling ({maturityLimit}). Rated {series.maturityRating}.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    primaryEpisodeId
                      ? `/watch/${series.id}?episode=${encodeURIComponent(primaryEpisodeId)}`
                      : `/watch/${series.id}`
                  )
                }
                className="px-6 py-3 rounded-lg bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {progressEntry?.episodeNumber
                    ? `Resume S${progressEntry.seasonNumber || 1} E${progressEntry.episodeNumber}`
                    : 'Play Episode 1'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleWatchlist(series.id)}
                className="px-5 py-3 rounded-lg bg-white/10 border border-white/15 text-white text-sm font-medium hover:bg-white/15 transition-colors inline-flex items-center gap-2 cursor-pointer"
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
          )}
        </div>
      </section>

      {/* Seasons & Episodes */}
      <section className="w-full px-4 sm:px-8 lg:px-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {seasons.map((season) => (
              <button
                key={season.id}
                type="button"
                onClick={() => setSelectedSeasonNum(season.seasonNumber)}
                className={`px-4 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  activeSeason?.seasonNumber === season.seasonNumber
                    ? 'bg-[#E11D48] border-[#E11D48] text-white'
                    : 'bg-[#121216] border-white/10 text-[#A1A1AA] hover:text-white'
                }`}
              >
                Season {season.seasonNumber}
              </button>
            ))}
          </div>

          {activeSeason && (
            <Link
              to={`/series/${series.id}/season/${activeSeason.seasonNumber}`}
              className="text-xs font-medium text-[#D4AF37] hover:underline"
            >
              Open full Season {activeSeason.seasonNumber} guide
            </Link>
          )}
        </div>

        {activeSeason && (
          <div className="space-y-4">
            {activeSeason.overview && (
              <p className="text-sm text-[#A1A1AA] max-w-3xl">{activeSeason.overview}</p>
            )}

            <div className="divide-y divide-white/8 border-y border-white/8">
              {activeSeason.episodes.map((ep) => {
                const isLastWatched = progressEntry?.episodeId === ep.id;
                return (
                  <div
                    key={ep.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center gap-5"
                  >
                    <div className="w-full sm:w-52 aspect-video rounded-xl overflow-hidden bg-[#121216] border border-white/8 shrink-0 relative">
                      <MediaImage
                        src={ep.thumbnailUrl || series.backdropUrl}
                        alt={ep.title}
                        title={`E${ep.episodeNumber} · ${ep.title}`}
                        variant="thumbnail"
                        palette={series.posterPalette}
                      />
                    </div>

                    <div className="flex-1 space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="font-display text-base sm:text-lg font-semibold text-white">
                          {ep.episodeNumber}. {ep.title}
                        </h3>
                        <span className="text-xs font-mono tabular-nums text-[#A1A1AA] shrink-0">
                          {ep.runtimeMinutes}m
                        </span>
                      </div>
                      <p className="text-sm text-[#A1A1AA] leading-relaxed">{ep.synopsis}</p>
                      {isLastWatched && (
                        <p className="text-xs text-[#E11D48] font-medium">
                          Last watched position saved
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!permitted}
                      onClick={() =>
                        navigate(`/watch/${series.id}?episode=${encodeURIComponent(ep.id)}`)
                      }
                      className="px-4 py-2.5 rounded-lg bg-white/10 hover:bg-[#E11D48] text-white text-xs font-medium transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {similar.length > 0 && (
        <div className="w-full">
          <ContentCarousel
            title="More Like This"
            items={similar}
            progressMap={progressMap}
          />
        </div>
      )}
    </div>
  );
}
