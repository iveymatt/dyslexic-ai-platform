// ============================================================
// Stripe Integration Scaffold
// ============================================================
// Handles subscription management, checkout sessions,
// and webhook processing.

import Stripe from 'stripe';
import type { SubscriptionTier } from '@/types';
import { TIER_CONFIGS } from '@/lib/schemas/tiers';

// Initialize Stripe (server-side only)
let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeInstance) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error('STRIPE_SECRET_KEY not set');
    }
    stripeInstance = new Stripe(key);
  }
  return stripeInstance;
}

/**
 * Create a Stripe checkout session for subscription upgrade.
 */
export async function createCheckoutSession(params: {
  userId: string;
  email: string;
  tier: SubscriptionTier;
  annual: boolean;
  successUrl: string;
  cancelUrl: string;
}): Promise<string> {
  const stripe = getStripe();
  const config = TIER_CONFIGS[params.tier];
  const priceId = params.annual ? config.stripeAnnualPriceId : config.stripePriceId;

  if (!priceId) {
    throw new Error(`No Stripe price ID configured for ${params.tier} tier`);
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer_email: params.email,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    metadata: {
      userId: params.userId,
      tier: params.tier,
    },
    subscription_data: {
      metadata: {
        userId: params.userId,
        tier: params.tier,
      },
    },
  });

  return session.url || '';
}

/**
 * Create a Stripe customer portal session for managing subscriptions.
 */
export async function createPortalSession(params: {
  stripeCustomerId: string;
  returnUrl: string;
}): Promise<string> {
  const stripe = getStripe();

  const session = await stripe.billingPortal.sessions.create({
    customer: params.stripeCustomerId,
    return_url: params.returnUrl,
  });

  return session.url;
}

/**
 * Cancel a subscription.
 */
export async function cancelSubscription(subscriptionId: string): Promise<void> {
  const stripe = getStripe();
  await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  });
}

/**
 * Map Stripe price ID to subscription tier.
 */
export function priceTierMap(): Record<string, SubscriptionTier> {
  const map: Record<string, SubscriptionTier> = {};
  for (const [tier, config] of Object.entries(TIER_CONFIGS)) {
    if (config.stripePriceId) {
      map[config.stripePriceId] = tier as SubscriptionTier;
    }
    if (config.stripeAnnualPriceId) {
      map[config.stripeAnnualPriceId] = tier as SubscriptionTier;
    }
  }
  return map;
}
