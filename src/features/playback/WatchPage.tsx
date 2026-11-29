import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { isMaturityAllowed } from '../../config/brand';
import { authorizePlaybackApi } from '../../services/api/client';
import type { StreamAuthorizationResponse } from '../../types/domain';
import { VideoPlayerEngine } from '../../components/player/VideoPlayerEngine';
import { PageLoadingScreen } from '../../components/ui/Skeletons';

function buildLocalFallbackAuthz(
  streamRefId: string,
  introStartSeconds?: number,
  introEndSeconds?: number
): StreamAuthorizationResponse {
  const isNoir = streamRefId.includes('tears');
  const isAlpine = streamRefId.includes('sintel');
  const streamUrl = isNoir
    ? '/media/noir_preview.mp4'
    : isAlpine
      ? '/media/alpine_preview.mp4'
      : '/media/scifi_preview.mp4';

  return {
    authorized: true,
    isDemoStream: true,
    provider: 'demo',
    providerNotice: 'VELOR Local Studio Stream Active.',
    streamType: 'mp4',
    streamUrl,
    fallbackStreamUrl: '/media/scifi_preview.mp4',
    tokenExpiresAt: Date.now() + 15 * 60 * 1000,
    qualities: ['Auto', '720p HD'],
    subtitles: [
      { id: 'off', label: 'Off', language: 'none' },
      { id: 'en', label: 'English (Sample CC)', language: 'en' },
      { id: 'es', label: 'Español (Sample)', language: 'es' },
    ],
    audioTracks: [{ id: 'orig', label: 'Original Audio', language: 'en' }],
    introStartSeconds,
    introEndSeconds,
  };
}

export default function WatchPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const episodeIdParam = searchParams.get('episode') || undefined;
  const navigate = useNavigate();

  const {
    catalog,
    firebaseUser,
    isDemoMode,
    activeProfile,
    progress,
    saveProgress,
    enterDemoMode,
  } = useApp();

  const [authz, setAuthz] = useState<StreamAuthorizationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [maturityBlocked, setMaturityBlocked] = useState(false);

  const item = useMemo(() => catalog.find((c) => c.id === id), [catalog, id]);

  const allEpisodes = useMemo(
    () => (item?.seasons ? item.seasons.flatMap((s) => s.episodes) : []),
    [item]
  );

  const activeEpisode = useMemo(() => {
    if (!item || allEpisodes.length === 0) return undefined;
    if (episodeIdParam) {
      return allEpisodes.find((e) => e.id === episodeIdParam) || allEpisodes[0];
    }
    return allEpisodes[0];
  }, [allEpisodes, episodeIdParam, item]);

  const nextEpisode = useMemo(() => {
    if (!activeEpisode) return undefined;
    const idx = allEpisodes.findIndex((e) => e.id === activeEpisode.id);
    return idx >= 0 && idx + 1 < allEpisodes.length ? allEpisodes[idx + 1] : undefined;
  }, [activeEpisode, allEpisodes]);

  const maturityLimit = activeProfile?.maturityLimit || 'TV-MA';

  useEffect(() => {
    if (!item) {
      setLoading(false);
      return;
    }

    if (!isMaturityAllowed(item.maturityRating, maturityLimit)) {
      setMaturityBlocked(true);
      setLoading(false);
      return;
    }

    setMaturityBlocked(false);

    if (!firebaseUser && !isDemoMode) {
      enterDemoMode();
    }

    let cancelled = false;
    setLoading(true);

    const streamRef = activeEpisode?.streamRefId || item.streamRefId;

    authorizePlaybackApi({
      contentId: item.id,
      episodeId: activeEpisode?.id,
      profileMaturityLimit: maturityLimit,
      isDemoMode: !firebaseUser || isDemoMode,
    })
      .then((res) => {
        if (!cancelled) setAuthz(res);
      })
      .catch(() => {
        if (!cancelled) {
          setAuthz(
            buildLocalFallbackAuthz(
              streamRef,
              activeEpisode?.introStartSeconds,
              activeEpisode?.introEndSeconds
            )
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeEpisode?.id,
    activeEpisode?.introEndSeconds,
    activeEpisode?.introStartSeconds,
    activeEpisode?.streamRefId,
    enterDemoMode,
    firebaseUser,
    isDemoMode,
    item,
    maturityLimit,
  ]);

  const existingProgress = useMemo(
    () => progress.find((p) => p.contentId === item?.id),
    [item?.id, progress]
  );

  const initialPos =
    existingProgress &&
    (!activeEpisode || existingProgress.episodeId === activeEpisode.id) &&
    !existingProgress.completed
      ? existingProgress.positionSeconds
      : 0;

  const handleProgressSync = useCallback(
    (positionSeconds: number, durationSeconds: number, completed: boolean) => {
      if (!item) return;
      saveProgress({
        contentId: item.id,
        contentType: item.contentType,
        positionSeconds,
        durationSeconds,
        completed,
        seasonNumber: activeEpisode?.seasonNumber,
        episodeNumber: activeEpisode?.episodeNumber,
        episodeId: activeEpisode?.id,
      });
    },
    [activeEpisode?.episodeNumber, activeEpisode?.id, activeEpisode?.seasonNumber, item, saveProgress]
  );

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold">Title not found</h1>
        <Link to="/browse" className="text-sm text-[#E11D48] underline">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 py-3 sm:py-4 space-y-3">
      <div className="w-full max-w-[min(100%,calc((100dvh-11.5rem)*16/9))] mx-auto space-y-3">
        <div className="flex items-center justify-between gap-4">
          <Link
            to={item.contentType === 'series' ? `/series/${item.id}` : `/title/${item.id}`}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1AA] hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back to {item.title}
          </Link>
          <span className="text-xs text-[#A1A1AA] tabular-nums">
            Profile: {activeProfile?.name || 'Guest'} · Ceiling: {maturityLimit}
          </span>
        </div>

        {loading ? (
          <PageLoadingScreen />
        ) : maturityBlocked ? (
          <div className="rounded-2xl bg-[#121216] border border-white/10 p-10 text-center space-y-4">
            <ShieldAlert className="w-10 h-10 text-amber-400 mx-auto" />
            <div className="space-y-1.5 max-w-md mx-auto">
              <h1 className="font-display text-xl font-semibold">
                Restricted by Profile Maturity Ceiling ({maturityLimit})
              </h1>
              <p className="text-sm text-[#A1A1AA]">
                {item.title} is rated {item.maturityRating}. Switch profiles or update parental controls to watch.
              </p>
            </div>
            <div className="flex justify-center gap-3">
              <Link
                to="/profiles"
                className="px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm font-medium"
              >
                Switch Profile
              </Link>
              <Link
                to="/parental-controls"
                className="px-5 py-2.5 rounded-lg bg-white/10 text-white text-sm font-medium"
              >
                Parental Controls
              </Link>
            </div>
          </div>
        ) : (
          <VideoPlayerEngine
            title={item.title}
            subtitle={
              activeEpisode
                ? `S${activeEpisode.seasonNumber} · E${activeEpisode.episodeNumber}: ${activeEpisode.title}`
                : `${item.releaseYear} · ${item.maturityRating}`
            }
            backdropUrl={activeEpisode?.thumbnailUrl || item.backdropUrl}
            posterPalette={item.posterPalette}
            authz={
              authz ||
              buildLocalFallbackAuthz(
                activeEpisode?.streamRefId || item.streamRefId,
                activeEpisode?.introStartSeconds,
                activeEpisode?.introEndSeconds
              )
            }
            initialPositionSeconds={initialPos}
            onProgressSync={handleProgressSync}
            onNextEpisode={
              nextEpisode
                ? () => navigate(`/watch/${item.id}?episode=${encodeURIComponent(nextEpisode.id)}`)
                : undefined
            }
            nextEpisodeLabel={
              nextEpisode ? `Next: E${nextEpisode.episodeNumber} ${nextEpisode.title}` : undefined
            }
          />
        )}
      </div>
    </div>
  );
}
