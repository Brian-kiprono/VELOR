import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { authorizeStream } from '../server/adapters/videoProvider';
import {
  markWebhookProcessed,
  verifyStripeWebhookSignature,
} from '../server/adapters/paymentAdapter';

describe('Video Provider & Payment Security Adapters', () => {
  it('rejects malformed streamRefId injections', () => {
    expect(() =>
      authorizeStream({
        streamRefId: 'https://evil.example.com/payload.m3u8',
        userId: 'user_1',
      })
    ).toThrow();
  });

  it('issues allowlisted demonstration stream when in demo mode', () => {
    const res = authorizeStream({
      streamRefId: 'demo-hls-bipbop',
      userId: 'user_1',
      introStartSeconds: 10,
      introEndSeconds: 35,
    });
    expect(res.authorized).toBe(true);
    expect(res.isDemoStream).toBe(true);
    expect(res.streamType).toBe('hls');
    expect(res.streamUrl).toBe('/media/hls/master.m3u8');
    expect(res.fallbackStreamUrl).toBe('/media/scifi_preview.mp4');
    expect(res.tokenExpiresAt).toBeGreaterThan(Date.now());
  });

  it('verifies valid Stripe HMAC signatures and rejects tampered payloads', () => {
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret_123';
    const rawBody = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
    const ts = Math.floor(Date.now() / 1000);
    const sig = crypto
      .createHmac('sha256', process.env.STRIPE_WEBHOOK_SECRET)
      .update(`${ts}.${rawBody}`)
      .digest('hex');

    expect(verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${sig}`).valid).toBe(true);
    expect(verifyStripeWebhookSignature(rawBody + 'tampered', `t=${ts},v1=${sig}`).valid).toBe(false);
  });

  it('enforces idempotent webhook processing', () => {
    const eventId = `evt_idempotent_${Date.now()}`;
    expect(markWebhookProcessed(eventId)).toBe(true);
    expect(markWebhookProcessed(eventId)).toBe(false);
  });
});
