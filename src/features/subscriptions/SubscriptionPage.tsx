import { useState } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import { useApp } from '../../app/providers';
import { SUBSCRIPTION_PLANS } from '../../config/brand';
import { createCheckoutSessionApi } from '../../services/api/client';

export default function SubscriptionPage() {
  const { account, firebaseUser, isDemoMode, readiness, notify } = useApp();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [adapterNotice, setAdapterNotice] = useState<string | null>(null);

  const currentTier = account?.subscriptionTier || 'free';
  const currentStatus = account?.subscriptionStatus || 'inactive';

  const handleCheckout = async (planId: 'standard' | 'cinema') => {
    if (!firebaseUser || isDemoMode) {
      notify('Sign in with a verified Firebase account to manage subscriptions.', 'warning');
      return;
    }
    setLoadingPlan(planId);
    setAdapterNotice(null);
    try {
      const res = await createCheckoutSessionApi(planId);
      if (res.configured && res.checkoutUrl) {
        window.location.assign(res.checkoutUrl);
      } else {
        setAdapterNotice(res.message);
      }
    } catch (err) {
      setAdapterNotice(err instanceof Error ? err.message : 'Checkout initiation failed.');
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="space-y-2 border-b border-white/8 pb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Subscription & Billing</h1>
        <p className="text-sm text-[#A1A1AA] tabular-nums">
          Current Plan: <strong className="text-white uppercase">{currentTier}</strong> · Entitlement Status:{' '}
          <strong className="text-white uppercase">{currentStatus}</strong>
        </p>
      </div>

      {!readiness?.stripeConfigured && (
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-sm text-amber-200">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">Payment Adapter in Development Mode</p>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              Stripe credentials (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_STANDARD, STRIPE_PRICE_CINEMA) are not configured on the server. VELOR never simulates paid activations without verified Stripe webhook confirmation.
            </p>
          </div>
        </div>
      )}

      {adapterNotice && (
        <div className="p-4 rounded-xl bg-[#121216] border border-white/15 text-sm text-[#D4D4D8]">
          {adapterNotice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = currentTier === plan.id;
          return (
            <div
              key={plan.id}
              className={`rounded-2xl bg-[#121216] border p-6 flex flex-col justify-between space-y-6 ${
                isCurrent ? 'border-[#E11D48]' : 'border-white/10'
              }`}
            >
              <div className="space-y-3">
                <p className="text-xs text-[#A1A1AA]">{plan.audience}</p>
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-xl font-semibold text-white">{plan.name}</h2>
                  <span className="font-display text-2xl font-bold tabular-nums">
                    {plan.priceMonthly}
                    <span className="text-xs font-normal text-[#A1A1AA]">/mo</span>
                  </span>
                </div>
                <p className="text-xs text-[#D4AF37] tabular-nums">
                  {plan.maxQuality} · {plan.maxProfiles} Profiles · {plan.concurrentStreams} Streams
                </p>
                <ul className="space-y-2 pt-3 border-t border-white/8 text-sm text-[#D4D4D8]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.id === 'free' ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 px-4 rounded-lg bg-white/5 text-xs font-medium text-[#A1A1AA]"
                >
                  {isCurrent ? 'Current Plan' : 'Base Tier'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={loadingPlan === plan.id || isCurrent}
                  onClick={() => handleCheckout(plan.id)}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#E11D48] text-white text-xs font-medium hover:bg-[#BE123C] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isCurrent
                    ? 'Active Plan'
                    : loadingPlan === plan.id
                      ? 'Preparing Checkout...'
                      : `Upgrade to ${plan.name}`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
