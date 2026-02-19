// ============================================================
// Agent Orchestrator
// ============================================================
// Handles agent execution: profile adaptation, prompt assembly,
// LLM dispatch, and usage tracking. This is the core runtime.

import type {
  AgentDefinition,
  CognitiveProfile,
  ChatMessage,
  LLMRequest,
  LLMResponse,
  UsageRecord,
} from '@/types';
import { profileToPromptContext } from '@/lib/schemas/cognitive-profile';
import { getProviderForModel } from '@/lib/providers/registry';
import { calculateCost } from '@/lib/providers/base';
import { v4 as uuid } from 'uuid';

interface OrchestratorOptions {
  agent: AgentDefinition;
  profile?: CognitiveProfile;
  chatHistory: ChatMessage[];
  userMessage: string;
  userId: string;
  chatId: string;
}

interface OrchestratorResult {
  response: LLMResponse;
  usageRecord: UsageRecord;
  systemPrompt: string;
}

/**
 * Build the complete system prompt by combining agent definition
 * with cognitive profile adaptations.
 */
export function buildSystemPrompt(
  agent: AgentDefinition,
  profile?: CognitiveProfile,
): string {
  const parts: string[] = [];

  // Base agent prompt
  parts.push(agent.systemPrompt);

  // Profile-based context
  if (profile) {
    parts.push('\n--- USER COGNITIVE PROFILE ---');
    parts.push(profileToPromptContext(profile));

    // Apply adaptation rules
    for (const rule of agent.adaptationRules) {
      const value = getNestedValue(profile as unknown as Record<string, unknown>, rule.profileField);
      if (typeof value === 'number' && evaluateCondition(value, rule.condition, rule.threshold)) {
        parts.push(`\nADAPTATION: ${rule.promptModifier}`);
      }
    }
  }

  return parts.join('\n');
}

/**
 * Execute an agent interaction.
 */
export async function executeAgent(options: OrchestratorOptions): Promise<OrchestratorResult> {
  const { agent, profile, chatHistory, userMessage, userId, chatId } = options;

  // Build system prompt with profile adaptations
  const systemPrompt = buildSystemPrompt(agent, profile);

  // Assemble message history
  const messages: LLMRequest['messages'] = [
    { role: 'system', content: systemPrompt },
  ];

  // Add chat history (limit to last 20 messages to manage context)
  const recentHistory = chatHistory.slice(-20);
  for (const msg of recentHistory) {
    if (msg.role === 'user' || msg.role === 'assistant') {
      messages.push({ role: msg.role, content: msg.content });
    }
  }

  // Add current user message
  messages.push({ role: 'user', content: userMessage });

  // Build LLM request
  const request: LLMRequest = {
    model: agent.modelPreference,
    messages,
    temperature: agent.temperature,
    maxTokens: agent.maxTokens,
    userId,
    agentId: agent.id,
  };

  // Get provider and execute
  const provider = getProviderForModel(agent.modelPreference);
  const response = await provider.chat(request);

  // Create usage record
  const usageRecord: UsageRecord = {
    id: uuid(),
    userId,
    agentId: agent.id,
    chatId,
    modelUsed: response.model,
    tokensInput: response.usage.inputTokens,
    tokensOutput: response.usage.outputTokens,
    tokensTotal: response.usage.totalTokens,
    estimatedCost: calculateCost(
      response.usage.inputTokens,
      response.usage.outputTokens,
      agent.modelPreference,
    ),
    timestamp: new Date().toISOString(),
  };

  return { response, usageRecord, systemPrompt };
}

/**
 * Execute agent with streaming response.
 */
export async function executeAgentStreaming(
  options: OrchestratorOptions,
  onChunk: (chunk: string) => void,
): Promise<OrchestratorResult> {
  const { agent, profile, chatHistory, userMessage, userId, chatId } = options;

  const systemPrompt = buildSystemPrompt(agent, profile);

  const messages: LLMRequest['messages'] = [
    { role: 'system', content: systemPrompt },
  ];

  const recentHistory = chatHistory.slice(-20);
  for (const msg of recentHistory) {
    if (msg.role === 'user' || msg.role === 'assistant') {
      messages.push({ role: msg.role, content: msg.content });
    }
  }
  messages.push({ role: 'user', content: userMessage });

  const request: LLMRequest = {
    model: agent.modelPreference,
    messages,
    temperature: agent.temperature,
    maxTokens: agent.maxTokens,
    stream: true,
    userId,
    agentId: agent.id,
  };

  const provider = getProviderForModel(agent.modelPreference);

  return new Promise((resolve, reject) => {
    provider.chatStream(
      request,
      onChunk,
      (response) => {
        const usageRecord: UsageRecord = {
          id: uuid(),
          userId,
          agentId: agent.id,
          chatId,
          modelUsed: response.model,
          tokensInput: response.usage.inputTokens,
          tokensOutput: response.usage.outputTokens,
          tokensTotal: response.usage.totalTokens,
          estimatedCost: calculateCost(
            response.usage.inputTokens,
            response.usage.outputTokens,
            agent.modelPreference,
          ),
          timestamp: new Date().toISOString(),
        };
        resolve({ response, usageRecord, systemPrompt });
      },
    ).catch(reject);
  });
}

// --- Helpers ---

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce((current: unknown, key) => {
    if (current && typeof current === 'object' && key in (current as Record<string, unknown>)) {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function evaluateCondition(
  value: number,
  condition: string,
  threshold: number,
): boolean {
  switch (condition) {
    case 'gt': return value > threshold;
    case 'lt': return value < threshold;
    case 'gte': return value >= threshold;
    case 'lte': return value <= threshold;
    case 'eq': return value === threshold;
    default: return false;
  }
}
