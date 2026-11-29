import { useState } from 'react';
import { Film } from 'lucide-react';

interface MediaImageProps {
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  palette?: [string, string];
  variant?: 'poster' | 'backdrop' | 'thumbnail';
  className?: string;
  priority?: boolean;
}

export function MediaImage({
  src,
  alt,
  title,
  subtitle,
  palette = ['#18181F', '#9F1239'],
  variant = 'poster',
  className = '',
  priority = false,
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);
  const hasValidSrc = Boolean(src && src.trim().length > 0 && !failed);

  if (hasValidSrc) {
    return (
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full relative overflow-hidden flex flex-col justify-between p-4 select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 80% 15%, ${palette[1]}44 0%, ${palette[0]} 65%, #09090B 100%)`,
      }}
      role="img"
      aria-label={alt}
    >
      <svg
        viewBox="0 0 200 260"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="150" cy="56" r="76" stroke="white" strokeWidth="0.6" fill="none" />
        <circle cx="150" cy="56" r="44" stroke="white" strokeWidth="0.5" fill="none" />
        <line x1="0" y1="200" x2="200" y2="200" stroke="white" strokeWidth="0.5" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] text-white/60">
        <span className="font-display tracking-[0.16em] uppercase">VELOR</span>
        <Film className="w-3.5 h-3.5 text-white/50" aria-hidden="true" />
      </div>

      <div className="relative z-10 space-y-1">
        <p
          className={`font-display font-semibold tracking-tight text-white leading-tight ${
            variant === 'backdrop' ? 'text-2xl md:text-3xl max-w-lg' : 'text-base sm:text-lg'
          }`}
        >
          {title}
        </p>
        {subtitle && (
          <p className="text-xs text-white/65 truncate">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
