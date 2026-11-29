// Server-side Metadata Provider Adapter (e.g., TMDB)
// Strictly uses allowlisted official endpoint, never exposes credentials to the browser,
// and never assumes metadata APIs grant streaming rights.

interface MetadataSearchResult {
  externalId: number;
  title: string;
  mediaType: 'movie' | 'tv';
  releaseDate: string;
  overview: string;
  voteAverage: number;
}

interface CacheEntry {
  data: MetadataSearchResult[];
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry>();

export function isMetadataProviderConfigured(): boolean {
  return Boolean(process.env.TMDB_API_KEY && process.env.TMDB_API_KEY.trim().length > 0);
}

export async function searchExternalMetadata(query: string): Promise<{
  configured: boolean;
  results: MetadataSearchResult[];
  note: string;
}> {
  if (!isMetadataProviderConfigured()) {
    return {
      configured: false,
      results: [],
      note: 'External metadata provider (TMDB) is not configured. Set TMDB_API_KEY on the server to enable live external title lookup.',
    };
  }

  const normalized = query.trim().toLowerCase();
  if (!normalized || normalized.length > 100) {
    return { configured: true, results: [], note: 'Empty or invalid query.' };
  }

  const cached = searchCache.get(normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      configured: true,
      results: cached.data,
      note: 'Metadata retrieved from server cache (metadata only; streaming rights managed separately).',
    };
  }

  const apiKey = process.env.TMDB_API_KEY!.trim();
  const url = new URL('https://api.themoviedb.org/3/search/multi');
  url.searchParams.set('query', normalized);
  url.searchParams.set('include_adult', 'false');
  url.searchParams.set('language', 'en-US');

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`External metadata upstream returned ${response.status}`);
  }

  const body = (await response.json()) as {
    results?: Array<{
      id: number;
      media_type?: string;
      title?: string;
      name?: string;
      release_date?: string;
      first_air_date?: string;
      overview?: string;
      vote_average?: number;
    }>;
  };

  const results: MetadataSearchResult[] = (body.results || [])
    .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
    .slice(0, 8)
    .map((item) => ({
      externalId: item.id,
      title: item.title || item.name || 'Untitled',
      mediaType: item.media_type === 'tv' ? 'tv' : 'movie',
      releaseDate: item.release_date || item.first_air_date || '',
      overview: (item.overview || '').slice(0, 400),
      voteAverage: typeof item.vote_average === 'number' ? item.vote_average : 0,
    }));

  searchCache.set(normalized, {
    data: results,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  return {
    configured: true,
    results,
    note: 'External metadata lookup via TMDB adapter (catalog metadata only).',
  };
}
