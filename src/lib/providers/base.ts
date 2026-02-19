// ============================================================
// LLM Provider Abstraction Layer
// ============================================================
// Designed to swap providers without touching agent or UI code.
// Currently supports OpenAI. Add Anthropic, Google, local models
// by implementing the LLMProviderInterface.

import type { LLMRequest, LLMResponse, LLMModel } from '@/types';

export interface LLMProviderInterface {
  id: string;
  name: string;

  listModels(): LLMModel[];

  chat(request: LLMRequest): Promise<LLMResponse>;

  chatStream(
    request: LLMRequest,
    onChunk: (chunk: string) => void,
    onDone: (response: LLMResponse) => void,
  ): Promise<void>;

  estimateCost(inputTokens: number, outputTokens: number, model: string): number;
}

// Model cost registry (cents per 1M tokens)
export const MODEL_COSTS: Record<string, { input: number; output: number }> = {
  'gpt-4o': { input: 250, output: 1000 },
  'gpt-4o-mini': { input: 15, output: 60 },
  'gpt-4-turbo': { input: 1000, output: 3000 },
  'claude-3-5-sonnet': { input: 300, output: 1500 },
  'claude-3-5-haiku': { input: 80, output: 400 },
  'claude-3-opus': { input: 1500, output: 7500 },
  'gemini-1.5-pro': { input: 125, output: 500 },
  'gemini-1.5-flash': { input: 7.5, output: 30 },
};

export function calculateCost(
  inputTokens: number,
  outputTokens: number,
  model: string,
): number {
  const costs = MODEL_COSTS[model];
  if (!costs) return 0;

  const inputCost = (inputTokens / 1_000_000) * costs.input;
  const outputCost = (outputTokens / 1_000_000) * costs.output;
  return Math.round((inputCost + outputCost) * 100) / 100; // cents, 2 decimal
}
