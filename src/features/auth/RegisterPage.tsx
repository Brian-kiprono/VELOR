import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/providers';

export default function RegisterPage() {
  const { registerWithEmail, loginWithGoogle } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [providerHint, setProviderHint] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setProviderHint(false);
    if (name.trim().length < 2) {
      setError('Enter your name (at least 2 characters).');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      await registerWithEmail(name, email, password);
      navigate('/onboarding');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      if (msg.includes('operation-not-allowed')) {
        setProviderHint(true);
        setError('Email/Password registration is not yet enabled in Firebase Console.');
      } else if (msg.includes('email-already-in-use')) {
        setError('An account with this email already exists.');
      } else {
        setError('Unable to create account. Check your details and try again.');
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
          <h1 className="font-display text-2xl font-semibold tracking-tight">Create your VELOR account</h1>
          <p className="text-sm text-[#A1A1AA]">
            Set up your private viewing workspace and household profiles.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
            <div className="space-y-1">
              <p>{error}</p>
              {providerHint && (
                <p className="text-xs text-rose-300/90">
                  Enable Email/Password under Firebase Console → Authentication → Sign-in method, or register immediately with Google below.
                </p>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={async () => {
            setError(null);
            try {
              await loginWithGoogle();
              navigate('/onboarding');
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Google registration failed.');
            }
          }}
          className="w-full py-3 px-4 rounded-lg bg-white text-black font-medium text-sm hover:bg-zinc-200 transition-colors cursor-pointer"
        >
          Register with Google
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="px-3 text-xs text-[#71717A]">or register with email</span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#D4D4D8]">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Mercer"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#D4D4D8]">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#D4D4D8]">
              Password (8+ characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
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
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#A1A1AA] pt-2">
          Already have an account?{' '}
          <Link to="/login" className="text-white font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>

      <div className="text-center text-xs text-[#71717A]">
        Passwords are managed exclusively by Firebase Authentication.
      </div>
    </div>
  );
}
