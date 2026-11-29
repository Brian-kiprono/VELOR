import { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { MATURITY_ORDER } from '../../config/brand';
import { checkAdminReadinessApi } from '../../services/api/client';
import {
  listFirestoreCatalogAdmin,
  saveAdminCatalogTitle,
} from '../../services/firebase/repository';
import type { CatalogTitle, ContentType, MaturityRating } from '../../types/domain';

export default function AdminPage() {
  const { firebaseUser, isAdmin, catalog, notify } = useApp();
  const [serverVerified, setServerVerified] = useState(false);
  const [firestoreItems, setFirestoreItems] = useState<CatalogTitle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create/Edit form
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [contentType, setContentType] = useState<ContentType>('movie');
  const [genresText, setGenresText] = useState('Sci-Fi, Thriller');
  const [releaseYear, setReleaseYear] = useState(2026);
  const [maturityRating, setMaturityRating] = useState<MaturityRating>('PG-13');
  const [runtimeMinutes, setRuntimeMinutes] = useState(115);
  const [director, setDirector] = useState('');
  const [streamRefId, setStreamRefId] = useState('demo-hls-bipbop');
  const [published, setPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    Promise.all([checkAdminReadinessApi(), listFirestoreCatalogAdmin()])
      .then(([, items]) => {
        setServerVerified(true);
        setFirestoreItems(items);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Admin verification failed.');
      })
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-5">
        <ShieldAlert className="w-12 h-12 text-[#E11D48] mx-auto" />
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold">Administrator Access Required</h1>
          <p className="text-sm text-[#A1A1AA]">
            Content administration is restricted to verified platform administrators enforced by Firestore Security Rules and backend token verification.
          </p>
        </div>
        <Link
          to="/browse"
          className="inline-block px-5 py-2.5 rounded-lg bg-white/10 text-sm font-medium text-white"
        >
          Return Home
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser?.email) return;
    const cleanId = id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    if (!cleanId || !title.trim() || !synopsis.trim() || !director.trim()) {
      notify('Complete all required catalog metadata fields.', 'warning');
      return;
    }

    await saveAdminCatalogTitle(firebaseUser.uid, firebaseUser.email, {
      id: cleanId,
      slug: cleanId,
      title,
      synopsis,
      contentType,
      genres: genresText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean),
      releaseYear,
      maturityRating,
      runtimeMinutes,
      posterUrl: '/src/assets/images/poster_cyber_odyssey_1795954374599.jpg',
      backdropUrl: '/src/assets/images/hero_flagship_scifi_1795954373253.jpg',
      director,
      cast: ['Ensemble Cast'],
      isFeatured,
      published,
      ratingScore: 8.5,
      streamRefId,
    });
    notify(`Saved catalog record "${cleanId}" to Firestore.`, 'success');
    const refreshed = await listFirestoreCatalogAdmin();
    setFirestoreItems(refreshed);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Content Administration</h1>
          <p className="text-sm text-[#A1A1AA]">
            Publish catalog metadata to Firestore with server-enforced administrator authorization.
          </p>
        </div>
        {serverVerified && (
          <div className="inline-flex items-center gap-2 text-xs text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Server Admin Verified ({firebaseUser?.email})</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#A1A1AA]">Verifying administrator session...</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form
            onSubmit={handleSave}
            className="rounded-2xl bg-[#121216] border border-white/10 p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold">Create / Update Catalog Entry</h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Content ID / Slug</label>
                <input
                  type="text"
                  required
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  placeholder="orbital-echoes"
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Orbital Echoes"
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#D4D4D8]">Synopsis</label>
              <textarea
                required
                rows={3}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Type</label>
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value as ContentType)}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
                >
                  <option value="movie">Movie</option>
                  <option value="series">Series</option>
                  <option value="documentary">Documentary</option>
                  <option value="animation">Animation</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Year</label>
                <input
                  type="number"
                  value={releaseYear}
                  onChange={(e) => setReleaseYear(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Maturity</label>
                <select
                  value={maturityRating}
                  onChange={(e) => setMaturityRating(e.target.value as MaturityRating)}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
                >
                  {MATURITY_ORDER.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Director</label>
                <input
                  type="text"
                  required
                  value={director}
                  onChange={(e) => setDirector(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Runtime (min)</label>
                <input
                  type="number"
                  value={runtimeMinutes}
                  onChange={(e) => setRuntimeMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Genres (comma-separated)</label>
                <input
                  type="text"
                  value={genresText}
                  onChange={(e) => setGenresText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#D4D4D8]">Stream Provider Ref ID</label>
                <input
                  type="text"
                  value={streamRefId}
                  onChange={(e) => setStreamRefId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white font-mono"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="accent-[#E11D48]"
                />
                <span>Published</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-[#E11D48]"
                />
                <span>Featured in Hero</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer"
            >
              Publish to Firestore Catalog
            </button>
          </form>

          <div className="rounded-2xl bg-[#121216] border border-white/10 p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">
              Catalog Inventory ({firestoreItems.length} Firestore / {catalog.length} Built-in)
            </h2>
            <div className="divide-y divide-white/8 border-y border-white/8 max-h-[460px] overflow-y-auto text-sm">
              {[...firestoreItems, ...catalog].map((item, idx) => (
                <div key={`${item.id}-${idx}`} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{item.title}</p>
                    <p className="text-xs text-[#A1A1AA] tabular-nums">
                      {item.contentType} · {item.releaseYear} · {item.maturityRating} · {item.published ? 'Published' : 'Draft'}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#71717A] shrink-0">{item.id}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
