'use client';

import { useAppStore } from '@/stores/app-store';
import { getUsageWarningLevel } from '@/lib/usage/tracker';

export function UsageBanner() {
  const { usage, tier } = useAppStore();

  if (!usage) return null;

  const level = getUsageWarningLevel(usage.percentUsed);

  if (level === 'ok') return null;

  const configs = {
    warning: {
      bg: 'bg-yellow-500/10',
      border: 'border-yellow-500/30',
      text: 'text-yellow-300',
      message: `You've used ${usage.percentUsed}% of your monthly tokens.`,
    },
    critical: {
      bg: 'bg-orange-500/10',
      border: 'border-orange-500/30',
      text: 'text-orange-300',
      message: `${100 - usage.percentUsed}% of your monthly tokens remaining.`,
    },
    exceeded: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
      text: 'text-red-300',
      message: "You've reached your monthly limit.",
    },
  };

  const config = configs[level];

  return (
    <div className={`${config.bg} border-b ${config.border} px-4 py-2 flex items-center justify-between`}>
      <p className={`text-sm ${config.text}`}>
        {config.message}
      </p>
      {tier !== 'enterprise' && (
        <a
          href="/pricing"
          className="text-sm font-medium text-[#ff66cc] hover:text-[#ff88dd] transition-colors"
        >
          Upgrade →
        </a>
      )}
    </div>
  );
}
