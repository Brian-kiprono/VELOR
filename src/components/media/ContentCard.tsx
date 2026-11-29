import { Check, Info, Play, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';
import type { CatalogTitle, PlaybackProgress } from '../../types/domain';
import { MediaImage } from './MediaImage';

interface ContentCardProps {
  item: CatalogTitle;
  progressEntry?: PlaybackProgress;
  layout?: 'poster' | 'landscape';
}

export function ContentCard({
  item,
  progressEntry,
  layout = 'poster',
}: ContentCardProps) {
  const navigate = useNavigate();
  const { watchlist, toggleWatchlist } = useApp();
  const inWatchlist = watchlist.some((w) => w.contentId === item.id);

  const detailPath =
    item.contentType === 'series' ? `/series/${item.id}` : `/title/${item.id}`;
  const watchPath = progressEntry?.episodeId
    ? `/watch/${item.id}?episode=${encodeURIComponent(progressEntry.episodeId)}`
    : `/watch/${item.id}`;

  const progressPercent =
    progressEntry && progressEntry.durationSeconds > 0
      ? Math.min(
          100,
          Math.max(4, Math.round((progressEntry.positionSeconds / progressEntry.durationSeconds) * 100))
        )
      : 0;

  return (
    <article className="group relative flex flex-col gap-2.5">
      <div
        className={`relative overflow-hidden rounded-xl bg-[#121216] border border-white/8 transition-transform duration-200 group-hover:-translate-y-1 ${
          layout === 'landscape' ? 'aspect-video' : 'aspect-[2/3]'
        }`}
      >
        <Link
          to={detailPath}
          className="block w-full h-full focus-visible:outline-none"
          aria-label={`View details for ${item.title}`}
        >
          <MediaImage
            src={layout === 'landscape' ? item.backdropUrl : item.posterUrl}
            alt={`${item.title} artwork`}
            title={item.title}
            subtitle={`${item.genres[0]} · ${item.releaseYear}`}
            palette={item.posterPalette}
            variant={layout === 'landscape' ? 'backdrop' : 'poster'}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200" />
        </Link>

        {/* Action controls revealed on hover (desktop) and cleanly accessible */}
        <div className="absolute inset-x-0 bottom-0 p-3 flex items-center justify-between gap-2 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity duration-200 z-10">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate(watchPath)}
              className="w-9 h-9 rounded-full bg-[#E11D48] text-white flex items-center justify-center hover:bg-[#BE123C] transition-colors cursor-pointer shrink-0"
              aria-label={`Play ${item.title}`}
              title={`Play ${item.title}`}
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </button>

            <button
              type="button"
              onClick={() => toggleWatchlist(item.id)}
              className="w-9 h-9 rounded-full bg-black/75 border border-white/20 text-white flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer shrink-0"
              aria-label={inWatchlist ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
              title={inWatchlist ? 'In My List' : 'Add to My List'}
            >
              {inWatchlist ? <Check className="w-4 h-4 text-emerald-400" /> : <Plus className="w-4 h-4" />}
            </button>
          </div>

          <Link
            to={detailPath}
            className="w-9 h-9 rounded-full bg-black/75 border border-white/20 text-white flex items-center justify-center hover:bg-white/15 transition-colors shrink-0"
            aria-label={`More information about ${item.title}`}
            title="Details"
          >
            <Info className="w-4 h-4" />
          </Link>
        </div>

        {progressPercent > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15 z-20" aria-hidden="true">
            <div
              className="h-full bg-[#E11D48]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </div>

      {/* Clean unboxed typographic metadata (Zero-Pill Rule) */}
      <div className="space-y-0.5 px-0.5">
        <Link
          to={detailPath}
          className="block text-sm font-medium text-[#F4F4F6] hover:text-white truncate"
        >
          {item.title}
        </Link>
        <p className="text-xs text-[#A1A1AA] truncate tabular-nums">
          {item.releaseYear} · {item.maturityRating} ·{' '}
          {item.contentType === 'series'
            ? `${item.seasons?.length || 1} Season${(item.seasons?.length || 1) > 1 ? 's' : ''}`
            : `${item.runtimeMinutes}m`}
        </p>
      </div>
    </article>
  );
}
