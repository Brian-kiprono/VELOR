import { ArrowRight, Check, Play, ShieldCheck, Tv } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';
import { SUBSCRIPTION_PLANS } from '../../config/brand';
import { HERO_IMG_ALPINE, HERO_IMG_NOIR, HERO_IMG_SCIFI } from '../../data/catalog';
import { MediaImage } from '../../components/media/MediaImage';

export default function LandingPage() {
  const { firebaseUser, isDemoMode, enterDemoMode, catalog } = useApp();
  const navigate = useNavigate();
  const isAuthenticated = Boolean(firebaseUser || isDemoMode);

  const featured = catalog.slice(0, 3);

  const handleDemoLaunch = () => {
    enterDemoMode();
    navigate('/browse');
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F6]">
      {/* Minimal 3-Zone Top Bar */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#09090B]/80 backdrop-blur-md border-b border-white/8">
        <div className="w-full h-16 px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-8">
          <Link to="/" className="shrink-0" aria-label="VELOR">
            <img src="/logo.svg" alt="VELOR" className="h-7 w-auto" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]">
            <a href="#featured" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Originals
            </a>
            <a href="#architecture" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Experience
            </a>
            <a href="#plans" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Plans
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <Link
                to="/browse"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#E11D48] text-white hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0"
              >
                Open Library
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#E11D48] text-white hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-[88vh] flex items-end pt-24 pb-16 sm:pb-24 px-4 sm:px-8 lg:px-12 overflow-hidden">
        <div className="absolute inset-0">
          <MediaImage
            src={HERO_IMG_SCIFI}
            alt="Meridian Ring orbital cinema frame"
            title="Meridian Ring"
            variant="backdrop"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/60 to-black/35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/55 to-transparent" />
        </div>

        <div className="relative z-10 w-full space-y-6">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D4AF37]">
              Original Feature Films · Episodic Series · Documentaries
            </p>
            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.06]"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.85rem)', textWrap: 'balance' }}
            >
              Cinema engineered for quiet depth and precision playback.
            </h1>
            <p className="text-base sm:text-lg text-[#D4D4D8] leading-relaxed max-w-xl">
              VELOR pairs curated original storytelling with isolated household profiles, strict parental safeguards, and adaptive HLS streaming.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {isAuthenticated ? (
              <Link
                to="/browse"
                className="px-6 py-3 rounded-lg bg-[#E11D48] text-white font-medium text-sm hover:bg-[#BE123C] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" /> Enter Streaming Home
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="px-6 py-3 rounded-lg bg-[#E11D48] text-white font-medium text-sm hover:bg-[#BE123C] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleDemoLaunch}
                  className="px-6 py-3 rounded-lg bg-white/10 border border-white/15 text-white font-medium text-sm hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Explore Demo Mode
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Featured Originals Showcase */}
      <section id="featured" className="w-full px-4 sm:px-8 lg:px-12 py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/8 pb-5">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Curated Premieres
            </h2>
            <p className="text-sm text-[#A1A1AA]">
              Explore feature cinema, multi-season mysteries, and alpine fieldwork.
            </p>
          </div>
          <Link
            to="/discover"
            className="text-sm font-medium text-[#E11D48] hover:text-[#FB7185] transition-colors whitespace-nowrap shrink-0"
          >
            Browse full catalog
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { item: featured[0], img: HERO_IMG_SCIFI },
            { item: featured[1], img: HERO_IMG_NOIR },
            { item: featured[2], img: HERO_IMG_ALPINE },
          ].map(
            ({ item, img }) =>
              item && (
                <Link
                  key={item.id}
                  to={item.contentType === 'series' ? `/series/${item.id}` : `/title/${item.id}`}
                  className="group rounded-xl overflow-hidden bg-[#121216] border border-white/8 hover:border-white/20 transition-colors flex flex-col"
                >
                  <div className="aspect-video overflow-hidden relative">
                    <MediaImage
                      src={img}
                      alt={item.title}
                      title={item.title}
                      variant="backdrop"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#A1A1AA] tabular-nums">
                        {item.genres.slice(0, 2).join(' · ')} · {item.releaseYear} · {item.maturityRating}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#A1A1AA] line-clamp-2">{item.synopsis}</p>
                    </div>
                  </div>
                </Link>
              )
          )}
        </div>
      </section>

      {/* Experience Capabilities */}
      <section id="architecture" className="w-full px-4 sm:px-8 lg:px-12 py-16 border-t border-white/8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <Tv className="w-6 h-6 text-[#E11D48]" />
            <h3 className="font-display text-lg font-semibold">Adaptive HLS Playback</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Native HTML5 and dynamically loaded hls.js playback with quality switching, closed captions, keyboard shortcuts, and automatic progress resume.
            </p>
          </div>
          <div className="space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#D4AF37]" />
            <h3 className="font-display text-lg font-semibold">Isolated Household Profiles</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Each profile maintains private watchlists, viewing history, PIN locks, and server-enforced maturity ceilings up to TV-MA.
            </p>
          </div>
          <div className="space-y-3">
            <Play className="w-6 h-6 text-[#E11D48]" />
            <h3 className="font-display text-lg font-semibold">Zero-Trust Data Security</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Firebase Authentication, strict owner-verified Firestore rules, server-side stream authorization, and separated catalog metadata.
            </p>
          </div>
        </div>
      </section>

      {/* Plans Foundation */}
      <section id="plans" className="w-full px-4 sm:px-8 lg:px-12 py-16 border-t border-white/8 space-y-8">
        <div className="space-y-2 max-w-xl">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            Membership Tiers
          </h2>
          <p className="text-sm text-[#A1A1AA]">
            Clear household profile limits and stream quality across every tier. Billing integrates via Stripe Hosted Checkout when configured.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SUBSCRIPTION_PLANS.map((plan) => (
            <div
              key={plan.id}
              className="rounded-xl bg-[#121216] border border-white/10 p-6 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <p className="text-xs text-[#A1A1AA]">{plan.audience}</p>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-xl font-semibold text-white">{plan.name}</h3>
                  <span className="font-display text-2xl font-bold tabular-nums text-white">
                    {plan.priceMonthly}
                    <span className="text-xs font-normal text-[#A1A1AA]">/mo</span>
                  </span>
                </div>
                <p className="text-xs text-[#D4AF37] tabular-nums">
                  {plan.maxQuality} · {plan.maxProfiles} Profile{plan.maxProfiles > 1 ? 's' : ''} · {plan.concurrentStreams} Stream{plan.concurrentStreams > 1 ? 's' : ''}
                </p>
                <ul className="space-y-2 pt-2 border-t border-white/8 text-sm text-[#D4D4D8]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={isAuthenticated ? '/subscription' : '/register'}
                className="w-full py-2.5 px-4 rounded-lg bg-white/8 hover:bg-white/14 text-center text-sm font-medium text-white transition-colors"
              >
                {plan.id === 'free' ? 'Start Free Preview' : 'Select Plan'}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/8 py-10 px-4 sm:px-8 lg:px-12 text-xs text-[#A1A1AA]">
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4">
          <img src="/logo.svg" alt="VELOR" className="h-5 w-auto" />
          <p>© {new Date().getFullYear()} VELOR Streaming Platform. Built for production security and performance.</p>
        </div>
      </footer>
    </div>
  );
}
