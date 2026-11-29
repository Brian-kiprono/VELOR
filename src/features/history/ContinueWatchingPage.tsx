import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { ContentCard } from '../../components/media/ContentCard';

export default function ContinueWatchingPage() {
  const { visibleCatalog, progress } = useApp();

  const inProgress = useMemo(() => {
    const byId = new Map(visibleCatalog.map((c) => [c.id, c]));
    return progress
      .filter((p) => !p.completed && p.positionSeconds > 0)
      .map((p) => ({
        title: byId.get(p.contentId),
        entry: p,
      }))
      .filter((x): x is { title: NonNullable<typeof x.title>; entry: typeof x.entry } =>
        Boolean(x.title)
      );
  }, [progress, visibleCatalog]);

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="space-y-1 border-b border-white/8 pb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Continue Watching</h1>
        <p className="text-sm text-[#A1A1AA]">
          Resume movies and episodes from your last saved playback position.
        </p>
      </div>

      {inProgress.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-[#121216] border border-white/8 rounded-2xl">
          <p className="font-display text-lg font-medium text-white">Nothing currently in progress</p>
          <p className="text-sm text-[#A1A1AA]">
            Start watching any title and your resume timestamp will appear here.
          </p>
          <Link
            to="/browse"
            className="inline-block px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-xs font-medium"
          >
            Browse Home
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {inProgress.map(({ title, entry }) => (
            <ContentCard
              key={title.id}
              item={title}
              progressEntry={entry}
              layout="landscape"
            />
          ))}
        </div>
      )}
    </div>
  );
}
