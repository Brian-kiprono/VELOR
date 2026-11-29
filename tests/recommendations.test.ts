import { describe, expect, it } from 'vitest';
import { CATALOG_TITLES, EDITORIAL_COLLECTIONS } from '../src/data/catalog';
import { GENRES, isMaturityAllowed } from '../src/config/brand';
import { buildRecommendations, getSimilarTitles } from '../src/services/recommendations/engine';
import type { UserProfile } from '../src/types/domain';

const baseProfile: UserProfile = {
  id: 'p1',
  ownerId: 'u1',
  name: 'Alex',
  avatarKey: 'crimson-aperture',
  language: 'en',
  isRestricted: false,
  maturityLimit: 'TV-MA',
  pinEnabled: false,
  preferredGenres: [],
  autoplayNext: true,
  subtitlesDefault: false,
};

describe('Maturity Ceiling & Recommendation Engine', () => {
  it('enforces maturity rating boundaries strictly', () => {
    expect(isMaturityAllowed('G', 'PG')).toBe(true);
    expect(isMaturityAllowed('PG', 'PG')).toBe(true);
    expect(isMaturityAllowed('PG-13', 'PG')).toBe(false);
    expect(isMaturityAllowed('TV-MA', 'PG-13')).toBe(false);
    expect(isMaturityAllowed('R', 'TV-MA')).toBe(true);
  });

  it('returns non-personalized discovery selections for brand new profiles without history', () => {
    const rec = buildRecommendations({
      catalog: CATALOG_TITLES,
      profile: baseProfile,
      progress: [],
      watchlist: [],
    });
    expect(rec.isPersonalized).toBe(false);
    expect(rec.titles.length).toBeGreaterThan(0);
  });

  it('respects restricted profile maturity ceiling in recommendations', () => {
    const kidsProfile: UserProfile = {
      ...baseProfile,
      isRestricted: true,
      maturityLimit: 'PG',
      preferredGenres: ['Animation'],
    };
    const rec = buildRecommendations({
      catalog: CATALOG_TITLES,
      profile: kidsProfile,
      progress: [],
      watchlist: [],
    });
    expect(rec.titles.every((t) => isMaturityAllowed(t.maturityRating, 'PG'))).toBe(true);
  });

  it('personalizes recommendations when watch history exists and respects opt-out', () => {
    const rec = buildRecommendations({
      catalog: CATALOG_TITLES,
      profile: { ...baseProfile, preferredGenres: ['Sci-Fi'] },
      progress: [
        {
          ownerId: 'u1',
          profileId: 'p1',
          contentId: 'meridian-ring',
          contentType: 'movie',
          positionSeconds: 400,
          durationSeconds: 3600,
          completed: false,
        },
      ],
      watchlist: [],
    });
    expect(rec.isPersonalized).toBe(true);
    expect(rec.basisLabel).toContain('Meridian Ring');

    const optedOut = buildRecommendations({
      catalog: CATALOG_TITLES,
      profile: baseProfile,
      progress: [
        {
          ownerId: 'u1',
          profileId: 'p1',
          contentId: 'meridian-ring',
          contentType: 'movie',
          positionSeconds: 400,
          durationSeconds: 3600,
          completed: false,
        },
      ],
      watchlist: [],
      personalizationEnabled: false,
    });
    expect(optedOut.isPersonalized).toBe(false);
  });

  it('excludes target title from similar titles and enforces maturity limit', () => {
    const target = CATALOG_TITLES[0];
    const similar = getSimilarTitles(target, CATALOG_TITLES, 'PG-13');
    expect(similar.some((t) => t.id === target.id)).toBe(false);
    expect(similar.every((t) => isMaturityAllowed(t.maturityRating, 'PG-13'))).toBe(true);
  });

  it('ensures every genre including Sci-Fi has matching titles and collections span full-width carousels', () => {
    for (const genre of GENRES) {
      const matches = CATALOG_TITLES.filter((t) =>
        t.published && t.genres.some((g) => g.toLowerCase() === genre.toLowerCase())
      );
      expect(matches.length).toBeGreaterThanOrEqual(3);
    }

    for (const col of EDITORIAL_COLLECTIONS) {
      expect(col.contentIds.length).toBeGreaterThanOrEqual(7);
    }
  });
});
