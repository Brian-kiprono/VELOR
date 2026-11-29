import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center px-6 text-center space-y-5">
      <p className="text-xs font-mono tracking-[0.2em] text-[#E11D48]">404</p>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
        Scene not found
      </h1>
      <p className="text-sm text-[#A1A1AA] max-w-md">
        The requested title or page could not be located in the VELOR library.
      </p>
      <div className="flex items-center gap-3">
        <Link
          to="/browse"
          className="px-5 py-2.5 rounded-lg bg-[#E11D48] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors"
        >
          Streaming Home
        </Link>
        <Link
          to="/discover"
          className="px-5 py-2.5 rounded-lg bg-white/8 text-white text-sm font-medium hover:bg-white/15 transition-colors"
        >
          Discover Catalog
        </Link>
      </div>
    </div>
  );
}
