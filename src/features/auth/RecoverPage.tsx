import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers';

export default function RecoverPage() {
  const { sendPasswordReset } = useApp();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch {
      setError('Unable to send reset instructions. Verify the email address and Firebase provider configuration.');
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
          <h1 className="font-display text-2xl font-semibold tracking-tight">Reset password</h1>
          <p className="text-sm text-[#A1A1AA]">
            Enter the email address associated with your account to receive recovery instructions.
          </p>
        </div>

        {sent ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-200 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p>If an account exists for {email}, a password reset email has been dispatched.</p>
              <Link to="/login" className="inline-block text-xs font-medium text-white underline">
                Return to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg p-3">
                {error}
              </p>
            )}
            <div className="space-y-1.5">
              <label htmlFor="recover-email" className="block text-xs font-medium text-[#D4D4D8]">
                Email Address
              </label>
              <input
                id="recover-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-white/12 text-sm text-white focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#E11D48] text-white font-medium text-sm hover:bg-[#BE123C] transition-colors cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-[#A1A1AA]">
          Remembered your password?{' '}
          <Link to="/login" className="text-white hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>

      <div />
    </div>
  );
}
