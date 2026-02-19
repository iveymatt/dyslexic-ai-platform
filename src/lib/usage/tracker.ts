// ============================================================
// Usage Tracking & Metering System
// ============================================================
// Tracks token consumption per user, enforces tier limits,
// and provides usage analytics for the dashboard.

import type { UsageRecord, UsageSummary, SubscriptionTier } from '@/types';
import { TIER_CONFIGS, getUsagePercentage } from '@/lib/schemas/tiers';

// In-memory store for MVP. Replace with Supabase in production.
const usageStore: Map<string, UsageRecord[]> = new Map();

/**
 * Record a usage event.
 */
export function recordUsage(record: UsageRecord): void {
  const records = usageStore.get(record.userId) || [];
  records.push(record);
  usageStore.set(record.userId, records);
}

/**
 * Get current month's token usage for a user.
 */
export function getCurrentMonthUsage(userId: string): number {
  const records = usageStore.get(userId) || [];
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  return records
    .filter(r => r.timestamp >= monthStart)
    .reduce((sum, r) => sum + r.tokensTotal, 0);
}

/**
 * Check if user can make a request (within limits).
 */
export function canMakeRequest(userId: string, tier: SubscriptionTier): {
  allowed: boolean;
  currentUsage: number;
  limit: number;
  percentUsed: number;
  upgradeNeeded: boolean;
} {
  const config = TIER_CONFIGS[tier];
  const currentUsage = getCurrentMonthUsage(userId);
  const limit = config.tokenLimit;

  if (limit === -1) {
    return { allowed: true, currentUsage, limit, percentUsed: 0, upgradeNeeded: false };
  }

  const percentUsed = getUsagePercentage(currentUsage, tier);

  return {
    allowed: currentUsage < limit,
    currentUsage,
    limit,
    percentUsed,
    upgradeNeeded: currentUsage >= limit,
  };
}

/**
 * Get usage summary for a specific month.
 */
export function getUsageSummary(userId: string, tier: SubscriptionTier, period?: string): UsageSummary {
  const records = usageStore.get(userId) || [];
  const now = new Date();
  const targetPeriod = period || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [year, month] = targetPeriod.split('-').map(Number);
  const monthStart = new Date(year, month - 1, 1).toISOString();
  const monthEnd = new Date(year, month, 0, 23, 59, 59).toISOString();

  const monthRecords = records.filter(r => r.timestamp >= monthStart && r.timestamp <= monthEnd);

  const byAgent: Record<string, number> = {};
  const byModel: Record<string, number> = {};
  const chatIds = new Set<string>();

  let totalTokens = 0;
  let totalCost = 0;

  for (const record of monthRecords) {
    totalTokens += record.tokensTotal;
    totalCost += record.estimatedCost;
    chatIds.add(record.chatId);

    byAgent[record.agentId] = (byAgent[record.agentId] || 0) + record.tokensTotal;
    byModel[record.modelUsed] = (byModel[record.modelUsed] || 0) + record.tokensTotal;
  }

  const config = TIER_CONFIGS[tier];

  return {
    userId,
    period: targetPeriod,
    totalTokens,
    totalCost,
    tokenLimit: config.tokenLimit,
    percentUsed: config.tokenLimit === -1 ? 0 : Math.round((totalTokens / config.tokenLimit) * 100),
    byAgent,
    byModel,
    conversationCount: chatIds.size,
  };
}

/**
 * Get usage warning level for UI display.
 */
export function getUsageWarningLevel(percentUsed: number): 'ok' | 'warning' | 'critical' | 'exceeded' {
  if (percentUsed >= 100) return 'exceeded';
  if (percentUsed >= 90) return 'critical';
  if (percentUsed >= 75) return 'warning';
  return 'ok';
}

/**
 * Estimate remaining conversations based on usage patterns.
 */
export function estimateRemainingConversations(
  userId: string,
  tier: SubscriptionTier,
): number {
  const config = TIER_CONFIGS[tier];
  if (config.tokenLimit === -1) return Infinity;

  const currentUsage = getCurrentMonthUsage(userId);
  const remaining = config.tokenLimit - currentUsage;
  if (remaining <= 0) return 0;

  // Estimate ~1,500 tokens per conversation
  return Math.floor(remaining / 1500);
}

/**
 * Clear all usage records (for testing).
 */
export function clearUsage(userId: string): void {
  usageStore.delete(userId);
}
