import { isMaturityAllowed } from '../../config/brand';
import type {
  CatalogTitle,
  PlaybackProgress,
  UserProfile,
  WatchlistItem,
} from '../../types/domain';

export interface RecommendationResult {
  titles: CatalogTitle[];
  basisLabel: string;
  isPersonalized: boolean;
}

/**
 * Lightweight rules-based recommendation engine.
 * Never fabricates personalized recommendations when no user behavior exists;
 * returns transparent discovery picks for new profiles instead.
 */
export function buildRecommendations(params: {
  catalog: CatalogTitle[];
  profile: UserProfile | null;
  progress: PlaybackProgress[];
  watchlist: WatchlistItem[];
  personalizationEnabled?: boolean;
}): RecommendationResult {
  const { catalog, profile, progress, watchlist, personalizationEnabled = true } = params;
  const maturityLimit = profile?.maturityLimit || 'TV-MA';

  const eligible = catalog.filter(
    (item) => item.published && isMaturityAllowed(item.maturityRating, maturityLimit)
  );

  const hasHistory = progress.length > 0;
  const hasWatchlist = watchlist.length > 0;
  const hasPreferredGenres = Boolean(profile?.preferredGenres && profile.preferredGenres.length > 0);

  if (!personalizationEnabled || (!hasHistory && !hasWatchlist && !hasPreferredGenres)) {
    const discovery = [...eligible]
      .sort((a, b) => b.ratingScore - a.ratingScore)
      .slice(0, 8);
    return {
      titles: discovery,
      basisLabel: 'Curated editorial discovery for new profiles',
      isPersonalized: false,
    };
  }

  // Compute genre weights from actual watch history, favorites, and profile preferences
  const genreWeights = new Map<string, number>();

  profile?.preferredGenres.forEach((genre) => {
    genreWeights.set(genre, (genreWeights.get(genre) || 0) + 2.5);
  });

  const byId = new Map(eligible.map((c) => [c.id, c]));

  progress.forEach((entry) => {
    const title = byId.get(entry.contentId);
    if (!title) return;
    const weight = entry.completed ? 3.5 : 2.0;
    title.genres.forEach((g) => genreWeights.set(g, (genreWeights.get(g) || 0) + weight));
  });

  watchlist.forEach((item) => {
    const title = byId.get(item.contentId);
    if (!title) return;
    const weight = item.isFavorite ? 3.0 : 1.8;
    title.genres.forEach((g) => genreWeights.set(g, (genreWeights.get(g) || 0) + weight));
  });

  const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.contentId));

  const scored = eligible
    .filter((item) => !completedIds.has(item.id))
    .map((item) => {
      const genreScore = item.genres.reduce((acc, g) => acc + (genreWeights.get(g) || 0), 0);
      return {
        item,
        score: genreScore + item.ratingScore * 0.4,
      };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);

  const topWatched = progress
    .map((p) => byId.get(p.contentId))
    .find((t): t is CatalogTitle => Boolean(t));

  const basisLabel = topWatched
    ? `Because you watched ${topWatched.title}`
    : hasPreferredGenres
      ? `Based on your ${profile!.preferredGenres.slice(0, 2).join(' & ')} preferences`
      : 'Based on your saved My List titles';

  return {
    titles: scored.slice(0, 10),
    basisLabel,
    isPersonalized: true,
  };
}

export function getSimilarTitles(
  target: CatalogTitle,
  catalog: CatalogTitle[],
  profileLimit: UserProfile['maturityLimit'] = 'TV-MA'
): CatalogTitle[] {
  return catalog
    .filter(
      (item) =>
        item.id !== target.id &&
        item.published &&
        isMaturityAllowed(item.maturityRating, profileLimit)
    )
    .map((item) => {
      const sharedGenres = item.genres.filter((g) => target.genres.includes(g)).length;
      const sameType = item.contentType === target.contentType ? 1 : 0;
      return { item, score: sharedGenres * 3 + sameType + item.ratingScore * 0.2 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 7)
    .map((x) => x.item);
}
