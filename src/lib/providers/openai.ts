// ============================================================
// OpenAI Provider Implementation
// ============================================================

import OpenAI from 'openai';
import type { LLMProviderInterface } from './base';
import type { LLMRequest, LLMResponse, LLMModel } from '@/types';
import { calculateCost } from './base';

export class OpenAIProvider implements LLMProviderInterface {
  id = 'openai';
  name = 'OpenAI';
  private client: OpenAI;

  constructor(apiKey?: string) {
    this.client = new OpenAI({
      apiKey: apiKey || process.env.OPENAI_API_KEY,
    });
  }

  listModels(): LLMModel[] {
    return [
      {
        id: 'gpt-4o',
        name: 'GPT-4o',
        providerId: 'openai',
        inputCostPer1M: 250,
        outputCostPer1M: 1000,
        maxContextTokens: 128000,
        supportsStreaming: true,
        supportsVision: true,
        supportsFunctionCalling: true,
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        providerId: 'openai',
        inputCostPer1M: 15,
        outputCostPer1M: 60,
        maxContextTokens: 128000,
        supportsStreaming: true,
        supportsVision: true,
        supportsFunctionCalling: true,
      },
    ];
  }

  async chat(request: LLMRequest): Promise<LLMResponse> {
    const start = Date.now();

    const completion = await this.client.chat.completions.create({
      model: request.model || 'gpt-4o-mini',
      messages: request.messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 2048,
    });

    const latencyMs = Date.now() - start;
    const choice = completion.choices[0];
    const usage = completion.usage;

    return {
      content: choice?.message?.content || '',
      model: completion.model,
      usage: {
        inputTokens: usage?.prompt_tokens || 0,
        outputTokens: usage?.completion_tokens || 0,
        totalTokens: usage?.total_tokens || 0,
      },
      finishReason: choice?.finish_reason || 'unknown',
      latencyMs,
    };
  }

  async chatStream(
    request: LLMRequest,
    onChunk: (chunk: string) => void,
    onDone: (response: LLMResponse) => void,
  ): Promise<void> {
    const start = Date.now();
    let fullContent = '';

    const stream = await this.client.chat.completions.create({
      model: request.model || 'gpt-4o-mini',
      messages: request.messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 2048,
      stream: true,
      stream_options: { include_usage: true },
    });

    let inputTokens = 0;
    let outputTokens = 0;

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullContent += delta;
        onChunk(delta);
      }
      if (chunk.usage) {
        inputTokens = chunk.usage.prompt_tokens;
        outputTokens = chunk.usage.completion_tokens;
      }
    }

    onDone({
      content: fullContent,
      model: request.model || 'gpt-4o-mini',
      usage: {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
      },
      finishReason: 'stop',
      latencyMs: Date.now() - start,
    });
  }

  estimateCost(inputTokens: number, outputTokens: number, model: string): number {
    return calculateCost(inputTokens, outputTokens, model);
  }
}
