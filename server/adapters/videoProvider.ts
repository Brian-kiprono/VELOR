import crypto from 'node:crypto';
import type { StreamAuthorizationResponse } from '../../src/types/domain.ts';

export type VideoProviderMode = 'demo' | 'mux' | 'cloudflare' | 'custom_hls';

interface DemoMediaEntry {
  streamType: 'hls' | 'mp4';
  url: string;
  fallbackUrl: string;
  label: string;
  qualities: string[];
}

// Same-origin local demonstration streams generated via ffmpeg for zero-error playback
const DEMO_STREAM_ALLOWLIST: Record<string, DemoMediaEntry> = {
  'demo-hls-bipbop': {
    streamType: 'hls',
    url: '/media/hls/master.m3u8',
    fallbackUrl: '/media/scifi_preview.mp4',
    label: 'VELOR Adaptive HLS Demonstration Stream',
    qualities: ['Auto', '720p HD', '480p'],
  },
  'demo-mp4-tears': {
    streamType: 'mp4',
    url: '/media/noir_preview.mp4',
    fallbackUrl: '/media/scifi_preview.mp4',
    label: 'VELOR Studio Preview Stream',
    qualities: ['Auto', '720p HD'],
  },
  'demo-mp4-sintel': {
    streamType: 'mp4',
    url: '/media/alpine_preview.mp4',
    fallbackUrl: '/media/scifi_preview.mp4',
    label: 'VELOR Cinema Preview Stream',
    qualities: ['Auto', '720p HD'],
  },
  'demo-mp4-bunny': {
    streamType: 'mp4',
    url: '/media/scifi_preview.mp4',
    fallbackUrl: '/media/alpine_preview.mp4',
    label: 'VELOR Showcase Preview Stream',
    qualities: ['Auto', '720p HD'],
  },
};

const EPHEMERAL_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.VIDEO_SIGNING_SECRET || EPHEMERAL_SIGNING_SECRET;
}

export function getVideoProviderMode(): VideoProviderMode {
  const raw = (process.env.VIDEO_PROVIDER_MODE || 'demo').toLowerCase();
  if (raw === 'mux' || raw === 'cloudflare' || raw === 'custom_hls') {
    return raw;
  }
  return 'demo';
}

export function isVideoProviderConfigured(mode: VideoProviderMode): boolean {
  if (mode === 'mux') {
    return Boolean(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET);
  }
  if (mode === 'cloudflare') {
    return Boolean(
      process.env.CLOUDFLARE_STREAM_ACCOUNT_ID && process.env.CLOUDFLARE_STREAM_API_TOKEN
    );
  }
  if (mode === 'custom_hls') {
    return Boolean(process.env.VIDEO_SIGNING_SECRET);
  }
  return true;
}

function signPlaybackToken(streamRefId: string, uid: string, expiresAt: number): string {
  const payload = `${streamRefId}:${uid}:${expiresAt}`;
  return crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('hex');
}

export function authorizeStream(params: {
  streamRefId: string;
  userId: string;
  introStartSeconds?: number;
  introEndSeconds?: number;
}): StreamAuthorizationResponse {
  const mode = getVideoProviderMode();
  const expiresAt = Date.now() + 15 * 60 * 1000;

  if (!/^[a-zA-Z0-9_-]{3,128}$/.test(params.streamRefId)) {
    throw new Error('Invalid stream reference identifier.');
  }

  if (mode === 'mux' && isVideoProviderConfigured('mux')) {
    const token = signPlaybackToken(params.streamRefId, params.userId, expiresAt);
    return {
      authorized: true,
      isDemoStream: false,
      provider: 'mux',
      providerNotice: 'Authorized via Mux signed playback adapter.',
      streamType: 'hls',
      streamUrl: `https://stream.mux.com/${params.streamRefId}.m3u8?token=${token}`,
      tokenExpiresAt: expiresAt,
      qualities: ['Auto', '4K', '1080p', '720p'],
      subtitles: [
        { id: 'off', label: 'Off', language: 'none' },
        { id: 'en', label: 'English (CC)', language: 'en' },
      ],
      audioTracks: [
        { id: 'orig', label: 'Original Stereo / 5.1', language: 'en' },
      ],
      introStartSeconds: params.introStartSeconds,
      introEndSeconds: params.introEndSeconds,
    };
  }

  const demoEntry = DEMO_STREAM_ALLOWLIST[params.streamRefId] || DEMO_STREAM_ALLOWLIST['demo-mp4-bunny'];

  return {
    authorized: true,
    isDemoStream: true,
    provider: 'demo',
    providerNotice: `${demoEntry.label}. Configure Mux or Cloudflare Stream in server environment variables for external CDN delivery.`,
    streamType: demoEntry.streamType,
    streamUrl: demoEntry.url,
    fallbackStreamUrl: demoEntry.fallbackUrl,
    tokenExpiresAt: expiresAt,
    qualities: demoEntry.qualities,
    subtitles: [
      { id: 'off', label: 'Off', language: 'none' },
      { id: 'en', label: 'English (Sample CC)', language: 'en' },
      { id: 'es', label: 'Español (Sample)', language: 'es' },
    ],
    audioTracks: [
      { id: 'orig', label: 'Original Audio', language: 'en' },
    ],
    introStartSeconds: params.introStartSeconds,
    introEndSeconds: params.introEndSeconds,
  };
}
