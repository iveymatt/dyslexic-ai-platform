// ============================================================
// Provider Registry — Central provider management
// ============================================================

import type { LLMProviderInterface } from './base';
import { OpenAIProvider } from './openai';

const providers = new Map<string, LLMProviderInterface>();

export function registerProvider(provider: LLMProviderInterface): void {
  providers.set(provider.id, provider);
}

export function getProvider(id: string): LLMProviderInterface {
  const provider = providers.get(id);
  if (!provider) {
    throw new Error(`LLM provider "${id}" not registered. Available: ${Array.from(providers.keys()).join(', ')}`);
  }
  return provider;
}

export function getProviderForModel(modelId: string): LLMProviderInterface {
  // Convention: model IDs starting with gpt- are OpenAI, claude- are Anthropic, etc.
  if (modelId.startsWith('gpt-')) return getProvider('openai');
  // Future: add more provider mappings
  // if (modelId.startsWith('claude-')) return getProvider('anthropic');
  // if (modelId.startsWith('gemini-')) return getProvider('google');

  throw new Error(`No provider found for model "${modelId}"`);
}

export function listAllModels() {
  const models: ReturnType<LLMProviderInterface['listModels']> = [];
  Array.from(providers.values()).forEach((provider) => {
    models.push(...provider.listModels());
  });
  return models;
}

// Initialize default providers
export function initializeProviders(): void {
  if (process.env.OPENAI_API_KEY) {
    registerProvider(new OpenAIProvider());
  }
  // Future: register Anthropic, Google, etc.
}
