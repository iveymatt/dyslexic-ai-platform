'use client';

import { useAppStore } from '@/stores/app-store';
import { TIER_CONFIGS } from '@/lib/schemas/tiers';

export default function DashboardPage() {
  const { tier, usage, cognitiveProfile, chatSessions, agents } = useAppStore();

  const tierConfig = TIER_CONFIGS[tier];
  const totalMessages = chatSessions.reduce((sum, c) => sum + c.messages.length, 0);
  const totalTokens = usage?.totalTokens ?? 0;
  const totalCost = usage?.totalCost ?? 0;

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <a href="/" className="text-sm text-gray-500 hover:text-gray-300 mb-2 inline-block">
              ← Back to chat
            </a>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-gray-400 text-sm">Your usage, profile, and account overview</p>
          </div>
          <span className="px-3 py-1 rounded-full text-sm font-medium gradient-primary text-white uppercase">
            {tier}
          </span>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Conversations"
            value={chatSessions.length.toString()}
            subtext="total sessions"
          />
          <StatCard
            label="Messages"
            value={totalMessages.toString()}
            subtext="sent & received"
          />
          <StatCard
            label="Tokens Used"
            value={formatTokens(totalTokens)}
            subtext={`of ${tierConfig.tokenLimit === -1 ? 'unlimited' : formatTokens(tierConfig.tokenLimit)}`}
          />
          <StatCard
            label="Est. Cost"
            value={`$${(totalCost / 100).toFixed(2)}`}
            subtext="this month"
          />
        </div>

        {/* Usage Progress */}
        <div className="rounded-xl border border-[#2a2a4a] bg-[#0f0f1e] p-6 mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-white">Monthly Usage</h2>
            <span className="text-sm text-gray-400">
              {usage?.percentUsed ?? 0}% used
            </span>
          </div>
          <div className="w-full bg-[#1a1a2e] rounded-full h-3 mb-3">
            <div
              className={`h-3 rounded-full transition-all ${
                (usage?.percentUsed ?? 0) >= 90
                  ? 'bg-red-500'
                  : (usage?.percentUsed ?? 0) >= 75
                    ? 'bg-yellow-500'
                    : 'bg-gradient-to-r from-[#ff66cc] to-[#66ccff]'
              }`}
              style={{ width: `${Math.min(usage?.percentUsed ?? 0, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <span>{formatTokens(totalTokens)} used</span>
            <span>{tierConfig.tokenLimit === -1 ? 'Unlimited' : `${formatTokens(tierConfig.tokenLimit)} limit`}</span>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Agent Usage */}
          <div className="rounded-xl border border-[#2a2a4a] bg-[#0f0f1e] p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Agent Usage</h2>
            {usage?.byAgent && Object.keys(usage.byAgent).length > 0 ? (
              <div className="space-y-3">
                {Object.entries(usage.byAgent)
                  .sort(([, a], [, b]) => b - a)
                  .map(([agentId, tokens]) => {
                    const agent = agents.find(a => a.id === agentId);
                    const percent = totalTokens > 0 ? Math.round((tokens / totalTokens) * 100) : 0;
                    return (
                      <div key={agentId}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-300">
                            {agent?.icon} {agent?.name || agentId}
                          </span>
                          <span className="text-gray-500">{formatTokens(tokens)}</span>
                        </div>
                        <div className="w-full bg-[#1a1a2e] rounded-full h-1.5">
                          <div
                            className="h-1.5 rounded-full bg-[#ff66cc]"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No usage data yet. Start a conversation!</p>
            )}
          </div>

          {/* Cognitive Profile Summary */}
          <div className="rounded-xl border border-[#2a2a4a] bg-[#0f0f1e] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Cognitive Profile</h2>
              <a
                href="/assessment"
                className="text-sm text-[#ff66cc] hover:text-[#ff88dd]"
              >
                {cognitiveProfile ? 'Edit' : 'Create'} →
              </a>
            </div>
            {cognitiveProfile ? (
              <div className="space-y-3">
                <ProfileItem label="Name" value={cognitiveProfile.identity.displayName} />
                <ProfileItem
                  label="Conditions"
                  value={cognitiveProfile.identity.conditions.join(', ') || 'Not specified'}
                />
                <ProfileItem
                  label="Thinking"
                  value={`${cognitiveProfile.cognition.thinkingPattern.lateral > 50 ? 'Lateral' : 'Linear'} dominant`}
                />
                <ProfileItem
                  label="Communication"
                  value={`${cognitiveProfile.communication.tone}, ${cognitiveProfile.communication.detailLevel}`}
                />
                <ProfileItem
                  label="Completion"
                  value={`${cognitiveProfile.metadata.completionPercentage}%`}
                />
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-gray-500 text-sm mb-3">
                  No profile yet. Create one to personalize your AI experience.
                </p>
                <a
                  href="/assessment"
                  className="inline-block px-4 py-2 rounded-lg gradient-primary text-white text-sm font-medium hover:opacity-90"
                >
                  Start Assessment
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Plan Details */}
        <div className="mt-6 rounded-xl border border-[#2a2a4a] bg-[#0f0f1e] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Your Plan</h2>
            <a href="/pricing" className="text-sm text-[#ff66cc] hover:text-[#ff88dd]">
              {tier === 'free' ? 'Upgrade' : 'Change plan'} →
            </a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <PlanDetail label="Tier" value={tierConfig.name} />
            <PlanDetail label="Token Limit" value={tierConfig.tokenLimit === -1 ? 'Unlimited' : formatTokens(tierConfig.tokenLimit)} />
            <PlanDetail label="Agents" value={tierConfig.agentAccess} />
            <PlanDetail label="Profiles" value={tierConfig.maxProfiles === -1 ? 'Unlimited' : tierConfig.maxProfiles.toString()} />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, subtext }: { label: string; value: string; subtext: string }) {
  return (
    <div className="rounded-xl border border-[#2a2a4a] bg-[#0f0f1e] p-5">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">{label}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{subtext}</p>
    </div>
  );
}

function ProfileItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1">
      <span className="text-sm text-gray-400">{label}</span>
      <span className="text-sm text-gray-200">{value}</span>
    </div>
  );
}

function PlanDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <p className="text-sm font-medium text-white capitalize">{value}</p>
    </div>
  );
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toString();
}
