export type ContentType = 'movie' | 'series' | 'documentary' | 'animation';

export type MaturityRating = 'G' | 'PG' | 'PG-13' | 'TV-14' | 'R' | 'TV-MA';

export type UserRole = 'user' | 'content_admin' | 'platform_admin';

export type SubscriptionTier = 'free' | 'standard' | 'cinema';

export type SubscriptionStatus = 'inactive' | 'active' | 'past_due' | 'canceled';

export interface EpisodeInfo {
  id: string;
  contentId: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  synopsis: string;
  runtimeMinutes: number;
  thumbnailUrl?: string;
  introStartSeconds?: number;
  introEndSeconds?: number;
  streamRefId: string;
}

export interface SeasonInfo {
  id: string;
  contentId: string;
  seasonNumber: number;
  title: string;
  overview?: string;
  releaseYear: number;
  episodes: EpisodeInfo[];
}

export interface CatalogTitle {
  id: string;
  slug: string;
  title: string;
  tagline?: string;
  synopsis: string;
  contentType: ContentType;
  genres: string[];
  releaseYear: number;
  maturityRating: MaturityRating;
  runtimeMinutes: number;
  posterUrl: string;
  backdropUrl: string;
  posterPalette?: [string, string];
  trailerUrl?: string;
  director: string;
  cast: string[];
  productionStudio?: string;
  isFeatured: boolean;
  published: boolean;
  ratingScore: number;
  streamRefId: string;
  regionTags?: string[];
  awards?: string[];
  seasons?: SeasonInfo[];
}

export interface EditorialCollection {
  id: string;
  title: string;
  slug: string;
  description: string;
  contentIds: string[];
  sortOrder: number;
  published: boolean;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: SubscriptionStatus;
  activeProfileId?: string;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  id: string;
  ownerId: string;
  name: string;
  avatarKey: string;
  language: string;
  isRestricted: boolean;
  maturityLimit: MaturityRating;
  pinEnabled: boolean;
  pinHash?: string;
  preferredGenres: string[];
  autoplayNext: boolean;
  subtitlesDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WatchlistItem {
  ownerId: string;
  profileId: string;
  contentId: string;
  collectionTag: string;
  isFavorite: boolean;
  addedAt?: unknown;
}

export interface PlaybackProgress {
  ownerId: string;
  profileId: string;
  contentId: string;
  contentType: ContentType;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeId?: string;
  lastWatchedAt?: unknown;
}

export interface UserNotification {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  category: 'release' | 'security' | 'billing' | 'system';
  read: boolean;
  createdAt?: unknown;
}

export interface PlaybackTrack {
  id: string;
  label: string;
  language: string;
  url?: string;
}

export interface StreamAuthorizationResponse {
  authorized: boolean;
  isDemoStream: boolean;
  provider: 'demo' | 'mux' | 'cloudflare' | 'custom_hls';
  providerNotice: string;
  streamType: 'hls' | 'mp4';
  streamUrl: string;
  fallbackStreamUrl?: string;
  tokenExpiresAt: number;
  qualities: string[];
  subtitles: PlaybackTrack[];
  audioTracks: PlaybackTrack[];
  introStartSeconds?: number;
  introEndSeconds?: number;
}

export interface ProviderReadinessStatus {
  firebaseConfigured: boolean;
  appCheckConfigured: boolean;
  tmdbConfigured: boolean;
  videoProviderMode: 'demo' | 'mux' | 'cloudflare' | 'custom_hls';
  videoProviderReady: boolean;
  stripeConfigured: boolean;
  environment: string;
}
