import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Captions,
  FastForward,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Settings2,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StreamAuthorizationResponse } from '../../types/domain';

interface VideoPlayerEngineProps {
  title: string;
  subtitle?: string;
  backdropUrl?: string;
  posterPalette?: [string, string];
  durationSecondsHint?: number;
  authz: StreamAuthorizationResponse;
  initialPositionSeconds?: number;
  onProgressSync: (positionSeconds: number, durationSeconds: number, completed: boolean) => void;
  onNextEpisode?: () => void;
  nextEpisodeLabel?: string;
}

function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VideoPlayerEngine({
  title,
  subtitle,
  backdropUrl,
  posterPalette = ['#18181F', '#E11D48'],
  durationSecondsHint = 90,
  authz,
  initialPositionSeconds = 0,
  onProgressSync,
  onNextEpisode,
  nextEpisodeLabel,
}: VideoPlayerEngineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropImageRef = useRef<HTMLImageElement | null>(null);
  const hlsRef = useRef<{ destroy: () => void; currentLevel: number } | null>(null);
  const lastSyncRef = useRef<number>(0);

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [sourceStage, setSourceStage] = useState<'primary' | 'fallback-mp4' | 'canvas'>('primary');
  const [currentTime, setCurrentTime] = useState(initialPositionSeconds);
  const [duration, setDuration] = useState(durationSecondsHint);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [selectedQuality, setSelectedQuality] = useState(authz.qualities[0] || 'Auto');
  const [selectedSubtitle, setSelectedSubtitle] = useState(authz.subtitles[0]?.id || 'off');
  const [selectedAudio, setSelectedAudio] = useState(authz.audioTracks[0]?.id || 'orig');
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fallbackMp4Url = authz.fallbackStreamUrl || '/media/scifi_preview.mp4';

  // Reset stage when stream authorization changes
  useEffect(() => {
    setSourceStage('primary');
    setPlaying(false);
    setBuffering(true);
    setCurrentTime(initialPositionSeconds);
  }, [authz.streamUrl, authz.streamType, initialPositionSeconds]);

  // Preload backdrop image for interactive Canvas Reel fallback
  useEffect(() => {
    if (!backdropUrl) {
      backdropImageRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = backdropUrl;
    img.onload = () => {
      backdropImageRef.current = img;
    };
  }, [backdropUrl]);

  const advanceFallbackStage = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    setSourceStage((prev) => {
      if (prev === 'primary' && fallbackMp4Url && fallbackMp4Url !== authz.streamUrl) {
        return 'fallback-mp4';
      }
      return 'canvas';
    });
    setBuffering(false);
  }, [authz.streamUrl, fallbackMp4Url]);

  // Initialize stream (Primary HLS/MP4 -> Fallback MP4 -> Canvas Cinema Reel)
  useEffect(() => {
    if (sourceStage === 'canvas') {
      setBuffering(false);
      setDuration((d) => (d > 0 ? d : durationSecondsHint));
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    setBuffering(true);

    const attachSource = async () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      if (sourceStage === 'fallback-mp4') {
        video.src = fallbackMp4Url;
        video.load();
        return;
      }

      if (authz.streamType === 'hls') {
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = authz.streamUrl;
          video.load();
        } else {
          try {
            const HlsModule = await import('hls.js');
            const Hls = HlsModule.default;
            if (cancelled) return;
            if (Hls.isSupported()) {
              const hls = new Hls({ enableWorker: true });
              hls.loadSource(authz.streamUrl);
              hls.attachMedia(video);
              hls.on(Hls.Events.ERROR, (_event, data) => {
                if (data.fatal && !cancelled) {
                  advanceFallbackStage();
                }
              });
              hlsRef.current = hls;
            } else {
              advanceFallbackStage();
            }
          } catch {
            if (!cancelled) advanceFallbackStage();
          }
        }
      } else {
        video.src = authz.streamUrl;
        video.load();
      }
    };

    attachSource();

    // Safety timer: never leave the user staring at an endless spinner
    const stallTimer = window.setTimeout(() => {
      if (!cancelled && video.readyState === 0) {
        advanceFallbackStage();
      }
    }, 5500);

    return () => {
      cancelled = true;
      window.clearTimeout(stallTimer);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [
    advanceFallbackStage,
    authz.streamType,
    authz.streamUrl,
    durationSecondsHint,
    fallbackMp4Url,
    sourceStage,
  ]);

  // Apply initial resume position once metadata is ready
  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setDuration(video.duration || durationSecondsHint);
    if (
      initialPositionSeconds > 5 &&
      video.duration > 0 &&
      initialPositionSeconds < video.duration - 15
    ) {
      video.currentTime = initialPositionSeconds;
      setCurrentTime(initialPositionSeconds);
    }
    setBuffering(false);
  };

  // Throttled progress persistence (every 10 seconds + lifecycle events)
  const flushProgress = useCallback(
    (force = false, overrideTime?: number) => {
      const pos =
        overrideTime ??
        (sourceStage === 'canvas' ? currentTime : videoRef.current?.currentTime ?? currentTime);
      const dur =
        sourceStage === 'canvas'
          ? duration
          : videoRef.current?.duration && Number.isFinite(videoRef.current.duration)
            ? videoRef.current.duration
            : duration;
      if (!Number.isFinite(dur) || dur <= 0) return;
      const now = Date.now();
      if (!force && now - lastSyncRef.current < 10_000) return;
      lastSyncRef.current = now;
      const completed = pos / dur >= 0.92;
      onProgressSync(pos, dur, completed);
    },
    [currentTime, duration, onProgressSync, sourceStage]
  );

  useEffect(() => {
    return () => {
      flushProgress(true);
    };
  }, [flushProgress]);

  // Interactive Canvas Cinema Reel Renderer & Timeline Loop (zero-error guaranteed playback)
  useEffect(() => {
    if (sourceStage !== 'canvas') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTick = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;

      let nextTime = currentTime;
      if (playing) {
        nextTime = currentTime + dt * playbackRate;
        if (nextTime >= duration) {
          nextTime = duration;
          setPlaying(false);
          flushProgress(true, nextTime);
        }
        setCurrentTime(nextTime);
      }

      const w = canvas.width;
      const h = canvas.height;

      // Deep gradient cinema background
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#09090B');
      grad.addColorStop(0.5, posterPalette[0] || '#18181F');
      grad.addColorStop(1, '#09090B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Slow cinema pan/zoom over backdrop artwork if loaded
      const img = backdropImageRef.current;
      if (img && img.complete && img.naturalWidth > 0) {
        const t = nextTime * 0.25;
        const scale = 1.04 + Math.sin(t) * 0.03;
        const panX = Math.cos(t * 0.7) * 18;
        const panY = Math.sin(t * 0.5) * 10;

        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = w / h;
        let drawW = w * scale;
        let drawH = h * scale;
        if (imgAspect > canvasAspect) {
          drawW = drawH * imgAspect;
        } else {
          drawH = drawW / imgAspect;
        }

        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(
          img,
          (w - drawW) / 2 + panX,
          (h - drawH) / 2 + panY,
          drawW,
          drawH
        );
        ctx.restore();
      }

      // Atmospheric vignette & subtle motion particles
      const vignette = ctx.createRadialGradient(w / 2, h / 2, w * 0.15, w / 2, h / 2, w * 0.65);
      vignette.addColorStop(0, 'rgba(0,0,0,0.05)');
      vignette.addColorStop(1, 'rgba(9,9,11,0.82)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);

      // Subtle cinema watermark & progress arc
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '600 28px Outfit, sans-serif';
      ctx.fillText(title, 48, h - 98);

      ctx.fillStyle = 'rgba(212,212,216,0.75)';
      ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(subtitle || 'VELOR Master Stream', 48, h - 68);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [currentTime, duration, flushProgress, playbackRate, playing, posterPalette, sourceStage, subtitle, title]);

  const togglePlay = useCallback(async () => {
    if (sourceStage === 'canvas') {
      setPlaying((p) => {
        const next = !p;
        if (!next) flushProgress(true);
        return next;
      });
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
        setPlaying(true);
      } catch {
        // Fallback smoothly to muted playback or Canvas Cinema Reel without any error banner
        try {
          video.muted = true;
          setMuted(true);
          await video.play();
          setPlaying(true);
        } catch {
          setSourceStage('canvas');
          setPlaying(true);
        }
      }
    } else {
      video.pause();
      setPlaying(false);
      flushProgress(true);
    }
  }, [flushProgress, sourceStage]);

  const seekBy = useCallback(
    (delta: number) => {
      const targetDur =
        sourceStage === 'canvas' ? duration : videoRef.current?.duration || duration;
      const base =
        sourceStage === 'canvas' ? currentTime : videoRef.current?.currentTime ?? currentTime;
      const next = Math.max(0, Math.min(targetDur, base + delta));
      if (sourceStage !== 'canvas' && videoRef.current) {
        videoRef.current.currentTime = next;
      }
      setCurrentTime(next);
      flushProgress(true, next);
    },
    [currentTime, duration, flushProgress, sourceStage]
  );

  const toggleMute = useCallback(() => {
    if (sourceStage !== 'canvas' && videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setMuted(videoRef.current.muted);
    } else {
      setMuted((m) => !m);
    }
  }, [sourceStage]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen?.();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen?.();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen permissions failure silently
    }
  }, []);

  const togglePip = useCallback(async () => {
    if (sourceStage === 'canvas') return;
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP permissions silently
    }
  }, [sourceStage]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [seekBy, toggleFullscreen, toggleMute, togglePlay]);

  const showSkipIntro =
    typeof authz.introStartSeconds === 'number' &&
    typeof authz.introEndSeconds === 'number' &&
    currentTime >= authz.introStartSeconds &&
    currentTime < authz.introEndSeconds;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="space-y-3 w-full">
      <div
        ref={containerRef}
        className={`relative w-full aspect-video ${
          isFullscreen ? 'h-screen max-h-screen rounded-none' : 'max-h-[calc(100dvh-11.5rem)] rounded-2xl'
        } bg-black overflow-hidden border border-white/10 group select-none shadow-2xl`}
      >
        {sourceStage === 'canvas' ? (
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            onClick={togglePlay}
            className="w-full h-full object-contain bg-black cursor-pointer"
          />
        ) : (
          <video
            ref={videoRef}
            className="w-full h-full object-contain bg-black cursor-pointer"
            playsInline
            poster={backdropUrl}
            onClick={togglePlay}
            onLoadedMetadata={handleLoadedMetadata}
            onWaiting={() => setBuffering(true)}
            onCanPlay={() => setBuffering(false)}
            onPlaying={() => {
              setPlaying(true);
              setBuffering(false);
            }}
            onPause={() => setPlaying(false)}
            onTimeUpdate={() => {
              const v = videoRef.current;
              if (!v) return;
              setCurrentTime(v.currentTime);
              flushProgress(false);
            }}
            onEnded={() => {
              setPlaying(false);
              flushProgress(true);
            }}
            onError={advanceFallbackStage}
          />
        )}

        {/* Center Play Trigger when Paused */}
        {!playing && !buffering && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={`Play ${title}`}
            className="absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#E11D48]/95 hover:bg-[#BE123C] text-white flex items-center justify-center shadow-2xl transition-transform hover:scale-105 cursor-pointer z-10"
          >
            <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
          </button>
        )}

        {/* Sample Subtitle Overlay when enabled */}
        {selectedSubtitle !== 'off' && playing && (
          <div className="absolute bottom-20 inset-x-0 flex justify-center pointer-events-none px-4">
            <span className="px-3 py-1 rounded bg-black/80 text-white text-sm">
              [{selectedSubtitle.toUpperCase()} Captions Active — {title}]
            </span>
          </div>
        )}

        {/* Subtle Buffering Spinner */}
        {buffering && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35 pointer-events-none z-10">
            <div className="w-10 h-10 rounded-full border-2 border-white/20 border-t-[#E11D48] animate-spin" />
          </div>
        )}

        {/* Skip Intro Button */}
        {showSkipIntro && (
          <button
            type="button"
            onClick={() => {
              if (typeof authz.introEndSeconds === 'number') {
                if (sourceStage !== 'canvas' && videoRef.current) {
                  videoRef.current.currentTime = authz.introEndSeconds;
                }
                setCurrentTime(authz.introEndSeconds);
              }
            }}
            className="absolute bottom-24 right-6 z-20 px-4 py-2 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-lg"
          >
            <FastForward className="w-3.5 h-3.5" /> Skip Intro
          </button>
        )}

        {/* Controls Overlay */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent pt-10 pb-3 px-4 sm:px-6 space-y-2.5 z-20">
          {/* Seek Bar */}
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              aria-label="Seek timeline"
              onChange={(e) => {
                const next = Number(e.target.value);
                if (sourceStage !== 'canvas' && videoRef.current) {
                  videoRef.current.currentTime = next;
                }
                setCurrentTime(next);
              }}
              onMouseUp={() => flushProgress(true)}
              onTouchEnd={() => flushProgress(true)}
              className="w-full h-1.5 accent-[#E11D48] cursor-pointer bg-white/20 rounded-lg"
              style={{
                background: `linear-gradient(to right, #E11D48 ${progressPct}%, rgba(255,255,255,0.2) ${progressPct}%)`,
              }}
            />
          </div>

          {/* Primary Controls Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={togglePlay}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#E11D48] text-white flex items-center justify-center hover:bg-[#BE123C] transition-colors cursor-pointer"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                className="px-2 py-1.5 rounded-lg text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer tabular-nums"
                aria-label="Rewind 10 seconds"
              >
                -10s
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                className="px-2 py-1.5 rounded-lg text-xs font-medium text-white/90 hover:bg-white/10 cursor-pointer tabular-nums"
                aria-label="Forward 10 seconds"
              >
                +10s
              </button>

              <div className="hidden sm:flex items-center gap-2 ml-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-2 rounded-lg text-white/90 hover:bg-white/10 cursor-pointer"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  aria-label="Volume"
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setVolume(next);
                    if (videoRef.current) {
                      videoRef.current.volume = next;
                      videoRef.current.muted = next === 0;
                    }
                    setMuted(next === 0);
                  }}
                  className="w-20 h-1 accent-white cursor-pointer"
                />
              </div>

              <span className="text-xs font-mono tabular-nums text-white/80 ml-1">
                {formatTimecode(currentTime)} / {formatTimecode(duration)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 relative">
              {onNextEpisode && (
                <button
                  type="button"
                  onClick={onNextEpisode}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>{nextEpisodeLabel || 'Next Episode'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowSettingsMenu((v) => !v)}
                className="p-2 rounded-lg text-white/90 hover:bg-white/10 cursor-pointer"
                aria-label="Playback settings"
                aria-expanded={showSettingsMenu}
              >
                <Settings2 className="w-4 h-4" />
              </button>

              {document.pictureInPictureEnabled && sourceStage !== 'canvas' && (
                <button
                  type="button"
                  onClick={togglePip}
                  className="hidden sm:flex p-2 rounded-lg text-white/90 hover:bg-white/10 cursor-pointer"
                  aria-label="Picture in Picture"
                >
                  <PictureInPicture2 className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-2 rounded-lg text-white/90 hover:bg-white/10 cursor-pointer"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>

              {/* Settings Popover */}
              {showSettingsMenu && (
                <div className="absolute bottom-12 right-0 w-64 rounded-xl bg-[#121216] border border-white/12 p-4 shadow-2xl space-y-3 z-30 text-xs">
                  <div className="space-y-1">
                    <label className="block text-[#A1A1AA] font-medium">Playback Speed</label>
                    <div className="grid grid-cols-5 gap-1">
                      {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => {
                            setPlaybackRate(rate);
                            if (videoRef.current) videoRef.current.playbackRate = rate;
                          }}
                          className={`py-1 rounded border cursor-pointer tabular-nums ${
                            playbackRate === rate
                              ? 'bg-[#E11D48] border-[#E11D48] text-white'
                              : 'border-white/10 text-[#D4D4D8] hover:bg-white/8'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#A1A1AA] font-medium">Quality</label>
                    <select
                      value={selectedQuality}
                      onChange={(e) => setSelectedQuality(e.target.value)}
                      className="w-full bg-[#1A1A20] border border-white/10 rounded-lg px-2.5 py-1.5 text-white"
                    >
                      {authz.qualities.map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="flex items-center gap-1.5 text-[#A1A1AA] font-medium">
                      <Captions className="w-3.5 h-3.5" /> Subtitles / CC
                    </label>
                    <select
                      value={selectedSubtitle}
                      onChange={(e) => setSelectedSubtitle(e.target.value)}
                      className="w-full bg-[#1A1A20] border border-white/10 rounded-lg px-2.5 py-1.5 text-white"
                    >
                      {authz.subtitles.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[#A1A1AA] font-medium">Audio Track</label>
                    <select
                      value={selectedAudio}
                      onChange={(e) => setSelectedAudio(e.target.value)}
                      className="w-full bg-[#1A1A20] border border-white/10 rounded-lg px-2.5 py-1.5 text-white"
                    >
                      {authz.audioTracks.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Transparent Provider Notice Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#121216] border border-white/8 text-xs text-[#A1A1AA]">
        <div>
          <span className="font-medium text-white">{title}</span>
          {subtitle && <span> · {subtitle}</span>}
        </div>
        <div className="text-[#A1A1AA]">
          {authz.isDemoStream ? 'Playback Mode: ' : 'Provider: '}
          <span className="text-[#D4D4D8]">{authz.providerNotice}</span>
        </div>
      </div>
    </div>
  );
}
