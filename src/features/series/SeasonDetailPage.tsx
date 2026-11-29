import { ArrowLeft, Play } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { MediaImage } from '../../components/media/MediaImage';

export default function SeasonDetailPage() {
  const { id, seasonNumber } = useParams();
  const navigate = useNavigate();
  const { catalog } = useApp();

  const series = catalog.find((c) => c.id === id && c.contentType === 'series');
  const seasonNum = Number(seasonNumber || 1);
  const season = series?.seasons?.find((s) => s.seasonNumber === seasonNum);

  if (!series || !season) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold">Season not found</h1>
        <Link to="/series" className="text-sm text-[#E11D48] underline">
          Return to Series
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <Link
        to={`/series/${series.id}`}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1AA] hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" /> Back to {series.title}
      </Link>

      <div className="space-y-2 border-b border-white/8 pb-6">
        <p className="text-xs text-[#D4AF37] uppercase tracking-widest">
          {series.title} · {season.releaseYear}
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{season.title}</h1>
        {season.overview && <p className="text-sm text-[#A1A1AA] max-w-2xl">{season.overview}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {season.episodes.map((ep) => (
          <div
            key={ep.id}
            className="rounded-xl bg-[#121216] border border-white/8 overflow-hidden flex flex-col justify-between"
          >
            <div className="aspect-video relative">
              <MediaImage
                src={ep.thumbnailUrl || series.backdropUrl}
                alt={ep.title}
                title={`Episode ${ep.episodeNumber}`}
                variant="thumbnail"
                palette={series.posterPalette}
              />
            </div>
            <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-1.5">
                <p className="text-xs text-[#A1A1AA] tabular-nums">
                  Episode {ep.episodeNumber} · {ep.runtimeMinutes} min
                </p>
                <h2 className="font-display text-lg font-semibold text-white">{ep.title}</h2>
                <p className="text-sm text-[#A1A1AA]">{ep.synopsis}</p>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate(`/watch/${series.id}?episode=${encodeURIComponent(ep.id)}`)
                }
                className="w-full py-2.5 px-4 rounded-lg bg-[#E11D48] text-white text-xs font-medium hover:bg-[#BE123C] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Watch Episode
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
