// ============================================================
// Chat API Route — Streaming agent responses
// ============================================================

import { NextRequest } from 'next/server';
import { executeAgent } from '@/lib/agents/orchestrator';
import { getAgentById } from '@/lib/agents/definitions';
import { canMakeRequest } from '@/lib/usage/tracker';
import { recordUsage } from '@/lib/usage/tracker';
import { initializeProviders } from '@/lib/providers/registry';
import type { ChatMessage, SubscriptionTier } from '@/types';

// Initialize providers on first request
let initialized = false;

export async function POST(request: NextRequest) {
  try {
    if (!initialized) {
      initializeProviders();
      initialized = true;
    }

    const body = await request.json();
    const {
      message,
      agentId,
      chatId,
      chatHistory = [],
      userId = 'demo-user',
      tier = 'free' as SubscriptionTier,
      profileData,
    } = body;

    if (!message || typeof message !== 'string') {
      return Response.json({ error: 'Message is required' }, { status: 400 });
    }

    // Check usage limits
    const usageCheck = canMakeRequest(userId, tier);
    if (!usageCheck.allowed) {
      return Response.json({
        error: 'Usage limit reached',
        usage: usageCheck,
        upgradeUrl: '/pricing',
      }, { status: 429 });
    }

    // Get agent definition
    const agent = getAgentById(agentId || 'think-out-loud');
    if (!agent) {
      return Response.json({ error: 'Agent not found' }, { status: 404 });
    }

    // Execute agent
    const result = await executeAgent({
      agent,
      profile: profileData,
      chatHistory: chatHistory as ChatMessage[],
      userMessage: message,
      userId,
      chatId: chatId || 'demo-chat',
    });

    // Record usage
    recordUsage(result.usageRecord);

    return Response.json({
      content: result.response.content,
      model: result.response.model,
      usage: result.response.usage,
      cost: result.usageRecord.estimatedCost,
      latencyMs: result.response.latencyMs,
    });
  } catch (error) {
    console.error('Chat API error:', error);

    // If no API key or no provider registered, return mock response for demo
    const errMsg = error instanceof Error ? error.message : '';
    if (
      errMsg.includes('API key') ||
      errMsg.includes('No provider found') ||
      errMsg.includes('not registered') ||
      !process.env.OPENAI_API_KEY
    ) {
      return Response.json({
        content: getMockResponse(),
        model: 'mock',
        usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
        cost: 0,
        latencyMs: 0,
        mock: true,
      });
    }

    return Response.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

function getMockResponse(): string {
  const responses = [
    "I hear you. Let's think through this together.\n\nWhat part of this feels most important to you right now? Sometimes naming the core challenge helps everything else click into place.",
    "That's an interesting way to look at it. Let me ask you this:\n\n**What would success look like here?**\n\nOnce we know the destination, we can work backwards to figure out the path.",
    "Good thinking. I notice you're connecting several ideas at once — that's a strength.\n\nLet me help you organize:\n\n• **Main idea:** What you just said\n• **Supporting thought:** The connection you made\n• **Next step:** What to explore next\n\nWhich of these feels most urgent?",
    "Let me break that down for you:\n\n**TL;DR:** You're working through a complex decision with multiple factors.\n\n**Key factors:**\n• What matters most to you (values)\n• What's realistic (constraints)\n• What you can control (actions)\n\n**My suggestion:** Start with what you can control. Everything else follows from there.\n\nWhat do you think?",
  ];
  return responses[Math.floor(Math.random() * responses.length)];
}
