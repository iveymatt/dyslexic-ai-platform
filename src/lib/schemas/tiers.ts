// ============================================================
// Subscription Tier Configuration
// ============================================================

import type { TierConfig, SubscriptionTier } from '@/types';

export const TIER_CONFIGS: Record<SubscriptionTier, TierConfig> = {
  free: {
    id: 'free',
    name: 'Free',
    monthlyPrice: 0,
    annualPrice: 0,
    tokenLimit: 50_000,
    agentAccess: 'basic',
    maxProfiles: 1,
    maxSeats: 1,
    features: [
      '3 basic agents',
      '~30 conversations/month',
      '1 cognitive profile',
      'Text input only',
      'Community support',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    monthlyPrice: 1900,          // $19.00
    annualPrice: 19000,          // $190.00/yr ($15.83/mo)
    tokenLimit: 500_000,
    agentAccess: 'standard',
    maxProfiles: 3,
    maxSeats: 1,
    features: [
      'All standard agents',
      '~300 conversations/month',
      '3 cognitive profiles',
      'Voice input + TTS',
      'Profile export (JSON)',
      'Email support',
    ],
    stripePriceId: process.env.STRIPE_PRO_MONTHLY_PRICE_ID,
    stripeAnnualPriceId: process.env.STRIPE_PRO_ANNUAL_PRICE_ID,
  },
  founder: {
    id: 'founder',
    name: 'Founder',
    monthlyPrice: 3900,          // $39.00
    annualPrice: 39000,          // $390.00/yr ($32.50/mo)
    tokenLimit: 1_500_000,
    agentAccess: 'all',
    maxProfiles: 10,
    maxSeats: 1,
    features: [
      'All agents + priority models',
      '~900 conversations/month',
      '10 cognitive profiles',
      'Voice input + TTS',
      'Profile export + sharing',
      'Early access features',
      'Priority support',
      'Founder badge',
    ],
    stripePriceId: process.env.STRIPE_FOUNDER_MONTHLY_PRICE_ID,
    stripeAnnualPriceId: process.env.STRIPE_FOUNDER_ANNUAL_PRICE_ID,
  },
  team: {
    id: 'team',
    name: 'Team',
    monthlyPrice: 2900,          // $29.00/seat
    annualPrice: 29000,          // $290.00/seat/yr
    tokenLimit: 1_000_000,       // per seat
    agentAccess: 'all',
    maxProfiles: -1,             // unlimited
    maxSeats: 50,
    features: [
      'Everything in Founder',
      'Multi-seat (5-50)',
      'Admin dashboard',
      'Shared profiles',
      'Team analytics',
      'SSO ready',
      'Dedicated support',
    ],
    stripePriceId: process.env.STRIPE_TEAM_MONTHLY_PRICE_ID,
    stripeAnnualPriceId: process.env.STRIPE_TEAM_ANNUAL_PRICE_ID,
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: 0,             // custom pricing
    annualPrice: 0,
    tokenLimit: -1,              // custom
    agentAccess: 'custom',
    maxProfiles: -1,
    maxSeats: -1,
    features: [
      'Everything in Team',
      'Unlimited seats',
      'Custom agents',
      'White-label option',
      'API access',
      'Custom integrations',
      'SLA guarantee',
      'Dedicated CSM',
    ],
  },
};

export function getTierConfig(tier: SubscriptionTier): TierConfig {
  return TIER_CONFIGS[tier];
}

export function canAccessAgent(userTier: SubscriptionTier, agentTier: SubscriptionTier): boolean {
  const hierarchy: SubscriptionTier[] = ['free', 'pro', 'founder', 'team', 'enterprise'];
  return hierarchy.indexOf(userTier) >= hierarchy.indexOf(agentTier);
}

export function isWithinTokenLimit(used: number, tier: SubscriptionTier): boolean {
  const config = TIER_CONFIGS[tier];
  if (config.tokenLimit === -1) return true; // unlimited
  return used < config.tokenLimit;
}

export function getUsagePercentage(used: number, tier: SubscriptionTier): number {
  const config = TIER_CONFIGS[tier];
  if (config.tokenLimit === -1) return 0;
  return Math.round((used / config.tokenLimit) * 100);
}

export function getUpgradeTier(current: SubscriptionTier): SubscriptionTier | null {
  const upgradeMap: Partial<Record<SubscriptionTier, SubscriptionTier>> = {
    free: 'pro',
    pro: 'founder',
    founder: 'team',
    team: 'enterprise',
  };
  return upgradeMap[current] ?? null;
}
