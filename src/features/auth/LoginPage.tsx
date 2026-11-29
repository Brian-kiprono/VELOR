import { useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';

export default function LoginPage() {
  const { loginWithGoogle, loginWithEmail, enterDemoMode } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [providerHint, setProviderHint] = useState(false);

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate('/profiles');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg.includes('popup-closed') ? 'Sign-in window was closed before completing.' : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setProviderHint(false);
    if (!email.trim() || password.length < 6) {
      setError('Enter a valid email address and password (minimum 6 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
      navigate('/profiles');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (msg.includes('operation-not-allowed')) {
        setProviderHint(true);
        setError('Email/Password sign-in is not yet enabled in Firebase Console.');
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        setError('Invalid email or password.');
      } else {
        setError('Sign-in failed. Verify your credentials and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F6] flex flex-col justify-between p-6 sm:p-10">
      <div className="max-w-[1440px] w-full mx-auto">
        <Link to="/" aria-label="VELOR Home">
          <img src="/logo.svg" alt="VELOR" className="h-7 w-auto" />
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto my-12 bg-[#121216] border border-white/10 rounded-2xl p-7 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-semibold tracking-tight">Sign in to VELOR</h1>
          <p className="text-sm text-[#A1A1AA]">
            Access your household profiles, synchronized watchlist, and playback progress.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
            <div className="space-y-1">
              <p>{error}</p>
              {providerHint && (
                <p className="text-xs text-rose-300/90">
                  Enable Email/Password in Firebase Console → Authentication → Sign-in method, or use Google Sign-In below.
                </p>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogle}
          className="w-full py-3 px-4 rounded-lg bg-white text-black font-medium text-sm hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <span>Continue with Google</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="px-3 text-xs text-[#71717A]">or with email</span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-[#D4D4D8]">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-medium text-[#D4D4D8]">
                Password
              </label>
              <Link to="/recover" className="text-xs text-[#E11D48] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#E11D48] text-white font-medium text-sm hover:bg-[#BE123C] transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="pt-4 border-t border-white/8 space-y-3 text-center">
          <button
            type="button"
            onClick={() => {
              enterDemoMode();
              navigate('/browse');
            }}
            className="w-full py-2.5 px-4 rounded-lg bg-white/5 border border-white/10 text-xs font-medium text-[#D4D4D8] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            Continue in Local Demo Mode
          </button>
          <p className="text-xs text-[#A1A1AA]">
            New to VELOR?{' '}
            <Link to="/register" className="text-white font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>

      <div className="text-center text-xs text-[#71717A]">
        Protected by Firebase Authentication & Zero-Trust Rules
      </div>
    </div>
  );
}
