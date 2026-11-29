import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CatalogTitle, PlaybackProgress } from '../../types/domain';
import { ContentCard } from './ContentCard';

interface ContentCarouselProps {
  title: string;
  subtitle?: string;
  items: CatalogTitle[];
  progressMap?: Map<string, PlaybackProgress>;
  layout?: 'poster' | 'landscape';
  seeAllHref?: string;
}

export function ContentCarousel({
  title,
  subtitle,
  items,
  progressMap,
  layout = 'poster',
  seeAllHref,
}: ContentCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  if (items.length === 0) return null;

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, Math.round(el.clientWidth * 0.8));
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="w-full space-y-4" aria-label={title}>
      <div className="flex items-end justify-between gap-4 px-4 sm:px-8 lg:px-12">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F4F4F6] truncate">
              {title}
            </h2>
            {seeAllHref && (
              <Link
                to={seeAllHref}
                className="text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Explore all
              </Link>
            )}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#A1A1AA] truncate">{subtitle}</p>
          )}
        </div>

        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            className="w-8 h-8 rounded-lg bg-[#121216] border border-white/10 flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#1A1A20] transition-colors cursor-pointer"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            className="w-8 h-8 rounded-lg bg-[#121216] border border-white/10 flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#1A1A20] transition-colors cursor-pointer"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Full-width edge-to-edge card row */}
      <div
        ref={scrollerRef}
        className="flex gap-4 overflow-x-auto no-scrollbar px-4 sm:px-8 lg:px-12 pb-1 scroll-smooth"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`shrink-0 ${
              layout === 'landscape'
                ? 'w-[76vw] sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]'
                : 'w-[44vw] sm:w-[calc((100%-3rem)/4)] md:w-[calc((100%-4rem)/5)] lg:w-[calc((100%-5rem)/6)] xl:w-[calc((100%-6rem)/7)]'
            }`}
          >
            <ContentCard
              item={item}
              progressEntry={progressMap?.get(item.id)}
              layout={layout}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
