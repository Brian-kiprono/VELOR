import crypto from 'node:crypto';

const processedWebhookIds = new Set<string>();

export function isPaymentProviderConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim().length > 0);
}

export async function createHostedCheckoutSession(params: {
  planId: 'standard' | 'cinema';
  userId: string;
  userEmail: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{
  configured: boolean;
  checkoutUrl?: string;
  message: string;
}> {
  if (!isPaymentProviderConfigured()) {
    return {
      configured: false,
      message:
        'Stripe billing is in Development Mode (STRIPE_SECRET_KEY not configured). Set STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_STANDARD, and STRIPE_PRICE_CINEMA on the server to activate live hosted checkout.',
    };
  }

  const priceId =
    params.planId === 'cinema'
      ? process.env.STRIPE_PRICE_CINEMA
      : process.env.STRIPE_PRICE_STANDARD;

  if (!priceId) {
    return {
      configured: false,
      message: `Missing server environment variable for ${params.planId} plan price ID.`,
    };
  }

  const form = new URLSearchParams();
  form.set('mode', 'subscription');
  form.set('success_url', params.successUrl);
  form.set('cancel_url', params.cancelUrl);
  form.set('customer_email', params.userEmail);
  form.set('client_reference_id', params.userId);
  form.set('line_items[0][price]', priceId);
  form.set('line_items[0][quantity]', '1');

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY!.trim()}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  if (!res.ok) {
    throw new Error(`Stripe checkout session creation failed with status ${res.status}`);
  }

  const session = (await res.json()) as { url?: string };
  return {
    configured: true,
    checkoutUrl: session.url,
    message: 'Stripe hosted checkout session created.',
  };
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined
): { valid: boolean; reason?: string } {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) {
    return { valid: false, reason: 'Webhook secret or signature header missing.' };
  }

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    })
  );

  const timestamp = parts['t'];
  const v1 = parts['v1'];
  if (!timestamp || !v1) {
    return { valid: false, reason: 'Malformed Stripe-Signature header.' };
  }

  // Reject signatures older than 5 minutes
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSec) || ageSec > 300) {
    return { valid: false, reason: 'Webhook timestamp tolerance exceeded.' };
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(v1, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'Signature mismatch.' };
  }

  return { valid: true };
}

export function markWebhookProcessed(eventId: string): boolean {
  if (processedWebhookIds.has(eventId)) {
    return false;
  }
  processedWebhookIds.add(eventId);
  if (processedWebhookIds.size > 5000) {
    const oldest = processedWebhookIds.values().next().value;
    if (oldest) processedWebhookIds.delete(oldest);
  }
  return true;
}
