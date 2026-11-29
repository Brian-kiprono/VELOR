import { useMemo } from 'react';
import { Play, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { MediaImage } from '../../components/media/MediaImage';

export default function WatchHistoryPage() {
  const { visibleCatalog, progress, deleteHistoryEntry, clearHistory } = useApp();
  const navigate = useNavigate();

  const entries = useMemo(() => {
    const byId = new Map(visibleCatalog.map((c) => [c.id, c]));
    return progress
      .map((p) => ({
        title: byId.get(p.contentId),
        entry: p,
      }))
      .filter((x): x is { title: NonNullable<typeof x.title>; entry: typeof x.entry } =>
        Boolean(x.title)
      );
  }, [progress, visibleCatalog]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Watch History</h1>
          <p className="text-sm text-[#A1A1AA]">
            Review or clear viewing activity for the active profile.
          </p>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={() => clearHistory()}
            className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            Clear All History
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-[#121216] border border-white/8 rounded-2xl">
          <p className="font-display text-lg font-medium text-white">Watch history is clear</p>
          <Link
            to="/browse"
            className="inline-block px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-xs font-medium"
          >
            Explore Titles
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-white/8 border-y border-white/8">
          {entries.map(({ title, entry }) => {
            const pct =
              entry.durationSeconds > 0
                ? Math.min(100, Math.round((entry.positionSeconds / entry.durationSeconds) * 100))
                : 0;
            return (
              <div
                key={title.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-28 aspect-video rounded-lg overflow-hidden bg-[#121216] border border-white/10 shrink-0">
                    <MediaImage
                      src={title.backdropUrl}
                      alt={title.title}
                      title={title.title}
                      variant="thumbnail"
                      palette={title.posterPalette}
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <Link
                      to={title.contentType === 'series' ? `/series/${title.id}` : `/title/${title.id}`}
                      className="font-display font-semibold text-white hover:underline block truncate"
                    >
                      {title.title}
                    </Link>
                    <p className="text-xs text-[#A1A1AA] tabular-nums">
                      {entry.completed ? 'Completed' : `${pct}% watched`}
                      {entry.seasonNumber && entry.episodeNumber
                        ? ` · S${entry.seasonNumber} E${entry.episodeNumber}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        entry.episodeId
                          ? `/watch/${title.id}?episode=${encodeURIComponent(entry.episodeId)}`
                          : `/watch/${title.id}`
                      )
                    }
                    className="px-3.5 py-2 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{entry.completed ? 'Rewatch' : 'Resume'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteHistoryEntry(title.id)}
                    className="p-2 rounded-lg text-[#A1A1AA] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    aria-label={`Remove ${title.title} from history`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
