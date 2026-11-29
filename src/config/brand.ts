import type { MaturityRating } from '../types/domain';

export const BRAND = {
  name: 'VELOR',
  tagline: 'Cinema Without Boundaries',
  description:
    'A next-generation streaming house for original feature films, acclaimed series, and landmark documentaries.',
  supportEmail: 'support@velor.example.com',
  primaryAdminEmail: 'kiprono.brian.rotich@gmail.com',
  colors: {
    canvas: '#09090B',
    surface: '#121216',
    elevated: '#1A1A20',
    accent: '#E11D48',
    gold: '#D4AF37',
    textPrimary: '#F4F4F6',
    textSecondary: '#A1A1AA',
  },
} as const;

export const MATURITY_ORDER: MaturityRating[] = [
  'G',
  'PG',
  'PG-13',
  'TV-14',
  'R',
  'TV-MA',
];

export function isMaturityAllowed(
  titleRating: MaturityRating,
  profileLimit: MaturityRating
): boolean {
  return MATURITY_ORDER.indexOf(titleRating) <= MATURITY_ORDER.indexOf(profileLimit);
}

export const PROFILE_AVATARS = [
  { key: 'crimson-aperture', label: 'Crimson Aperture', bg: '#2A0F18', fg: '#E11D48' },
  { key: 'obsidian-prism', label: 'Obsidian Prism', bg: '#18181F', fg: '#F4F4F6' },
  { key: 'amber-horizon', label: 'Amber Horizon', bg: '#261D0D', fg: '#D4AF37' },
  { key: 'slate-monolith', label: 'Slate Monolith', bg: '#121D29', fg: '#60A5FA' },
  { key: 'emerald-frame', label: 'Emerald Frame', bg: '#0E241C', fg: '#34D399' },
  { key: 'silver-reel', label: 'Silver Reel', bg: '#222228', fg: '#CBD5E1' },
] as const;

export const SUBSCRIPTION_PLANS = [
  {
    id: 'free' as const,
    name: 'Preview Access',
    audience: 'For exploring the catalog',
    priceMonthly: '$0',
    maxProfiles: 1,
    maxQuality: '720p HD',
    concurrentStreams: 1,
    features: [
      'Authorized sample playback mode',
      'Single viewing profile',
      'Watchlist & progress synchronization',
    ],
  },
  {
    id: 'standard' as const,
    name: 'Standard Cinema',
    audience: 'For everyday viewing',
    priceMonthly: '$14',
    maxProfiles: 3,
    maxQuality: '1080p Full HD',
    concurrentStreams: 2,
    features: [
      'Full 1080p adaptive HLS streaming',
      'Up to 3 isolated household profiles',
      'Parental PIN & maturity ceiling controls',
    ],
  },
  {
    id: 'cinema' as const,
    name: 'VELOR Premier',
    audience: 'For home theaters & families',
    priceMonthly: '$22',
    maxProfiles: 5,
    maxQuality: '4K HDR + Spatial Audio',
    concurrentStreams: 4,
    features: [
      '4K Ultra HD adaptive bitrate delivery',
      'Up to 5 isolated household profiles',
      'Priority access to premiere screenings',
    ],
  },
] as const;

export const GENRES = [
  'Sci-Fi',
  'Thriller',
  'Drama',
  'Documentary',
  'Mystery',
  'Adventure',
  'Animation',
  'History',
  'Crime',
  'Nature',
] as const;
