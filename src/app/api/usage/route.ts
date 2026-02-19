// ============================================================
// Usage API Route
// ============================================================

import { NextRequest } from 'next/server';
import { getUsageSummary, getCurrentMonthUsage, estimateRemainingConversations } from '@/lib/usage/tracker';
import type { SubscriptionTier } from '@/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get('userId') || 'demo-user';
  const tier = (searchParams.get('tier') || 'free') as SubscriptionTier;
  const period = searchParams.get('period') || undefined;

  const summary = getUsageSummary(userId, tier, period);
  const remaining = estimateRemainingConversations(userId, tier);

  return Response.json({
    summary,
    remainingConversations: remaining,
    currentMonthTokens: getCurrentMonthUsage(userId),
  });
}
