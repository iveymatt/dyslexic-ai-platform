// ============================================================
// Agents API Route
// ============================================================

import { NextRequest } from 'next/server';
import { BUILT_IN_AGENTS, getAgentsByTier } from '@/lib/agents/definitions';
import type { SubscriptionTier } from '@/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const tier = searchParams.get('tier') as SubscriptionTier | null;
  const category = searchParams.get('category');

  let agents = BUILT_IN_AGENTS;

  if (tier) {
    agents = getAgentsByTier(tier);
  }

  if (category) {
    agents = agents.filter(a => a.category === category);
  }

  // Strip system prompts from client response
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const safeAgents = agents.map(({ systemPrompt, ...rest }) => rest);

  return Response.json({ agents: safeAgents });
}
