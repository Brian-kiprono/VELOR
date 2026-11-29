import { auth } from '../firebase/client';
import type {
  CatalogTitle,
  MaturityRating,
  ProviderReadinessStatus,
  StreamAuthorizationResponse,
} from '../../types/domain';

async function buildAuthHeaders(isDemoMode: boolean): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  } else if (isDemoMode) {
    headers['X-Demo-Session'] = 'true';
  }
  return headers;
}

export async function fetchProviderReadiness(): Promise<ProviderReadinessStatus> {
  const res = await fetch('/api/system/status');
  if (!res.ok) {
    throw new Error('Unable to inspect system integration readiness.');
  }
  return res.json();
}

export async function searchCatalogApi(params: {
  q?: string;
  type?: string;
  genre?: string;
  year?: number;
  maturityLimit: MaturityRating;
  sort?: string;
  page?: number;
  limit?: number;
  includeExternal?: boolean;
}): Promise<{
  items: CatalogTitle[];
  total: number;
  page: number;
  totalPages: number;
  externalMetadata: {
    configured: boolean;
    results: Array<{
      externalId: number;
      title: string;
      mediaType: 'movie' | 'tv';
      releaseDate: string;
      overview: string;
      voteAverage: number;
    }>;
    note: string;
  } | null;
}> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.type) qs.set('type', params.type);
  if (params.genre) qs.set('genre', params.genre);
  if (params.year) qs.set('year', String(params.year));
  qs.set('maturityLimit', params.maturityLimit);
  if (params.sort) qs.set('sort', params.sort);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.includeExternal) qs.set('includeExternal', 'true');

  const res = await fetch(`/api/catalog/search?${qs.toString()}`);
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Search failed.');
  }
  return res.json();
}

export async function authorizePlaybackApi(params: {
  contentId: string;
  episodeId?: string;
  profileMaturityLimit: MaturityRating;
  isDemoMode: boolean;
}): Promise<StreamAuthorizationResponse> {
  const headers = await buildAuthHeaders(params.isDemoMode);
  const res = await fetch('/api/playback/authorize', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Playback authorization failed (${res.status}).`);
  }
  return res.json();
}

export async function createCheckoutSessionApi(planId: 'standard' | 'cinema'): Promise<{
  configured: boolean;
  checkoutUrl?: string;
  message: string;
}> {
  const headers = await buildAuthHeaders(false);
  const res = await fetch('/api/billing/checkout-session', {
    method: 'POST',
    headers,
    body: JSON.stringify({ planId }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Failed to initiate subscription checkout.');
  }
  return res.json();
}

export async function checkAdminReadinessApi(): Promise<{
  authorizedAdmin: string;
  maturityRatings: MaturityRating[];
  catalogCount: number;
}> {
  const headers = await buildAuthHeaders(false);
  const res = await fetch('/api/admin/readiness', { headers });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Administrator authorization required.');
  }
  return res.json();
}
