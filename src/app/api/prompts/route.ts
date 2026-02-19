// ============================================================
// /api/prompts — Prompt Library API
// ============================================================
// GET  → returns filtered, scored prompts
// POST → tracks prompt usage (increments popularity)

import { NextRequest, NextResponse } from 'next/server';
import { SEED_PROMPTS } from '@/lib/prompts/definitions';
import { filterAndScorePrompts } from '@/lib/prompts/matcher';
import type { SubscriptionTier, PromptPersona, PromptCategory } from '@/types';

// In-memory popularity tracking (replace with DB later)
const popularityMap = new Map<string, number>();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const tier = (searchParams.get('tier') as SubscriptionTier) || 'free';
    const persona = searchParams.get('persona') as PromptPersona | null;
    const category = searchParams.get('category') as PromptCategory | null;
    const search = searchParams.get('search') || null;
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    // Score and filter prompts (no profile from API — profile scoring is client-side)
    const scored = filterAndScorePrompts(SEED_PROMPTS, null, tier, {
      persona,
      category,
      search,
    });

    // Apply limit
    const results = scored.slice(0, limit).map(s => ({
      ...s.prompt,
      score: s.score,
      isLocked: s.isLocked,
      matchReasons: s.matchReasons,
      popularity: popularityMap.get(s.prompt.id) || s.prompt.popularity || 0,
    }));

    // Compute available filters
    const availablePersonas = Array.from(new Set(SEED_PROMPTS.map(p => p.persona)));
    const availableCategories = persona
      ? Array.from(new Set(SEED_PROMPTS.filter(p => p.persona === persona).map(p => p.category)))
      : Array.from(new Set(SEED_PROMPTS.map(p => p.category)));

    return NextResponse.json({
      prompts: results,
      total: scored.length,
      returned: results.length,
      filters: {
        personas: availablePersonas,
        categories: availableCategories,
      },
    });
  } catch (error) {
    console.error('Prompts API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch prompts' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { promptId, action } = body;

    if (!promptId || typeof promptId !== 'string') {
      return NextResponse.json(
        { error: 'promptId is required' },
        { status: 400 },
      );
    }

    // Verify prompt exists
    const prompt = SEED_PROMPTS.find(p => p.id === promptId);
    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt not found' },
        { status: 404 },
      );
    }

    if (action === 'use') {
      // Track usage — increment popularity
      const current = popularityMap.get(promptId) || prompt.popularity || 0;
      popularityMap.set(promptId, current + 1);

      return NextResponse.json({
        success: true,
        promptId,
        popularity: current + 1,
      });
    }

    return NextResponse.json(
      { error: 'Unknown action. Supported: "use"' },
      { status: 400 },
    );
  } catch (error) {
    console.error('Prompts POST error:', error);
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 },
    );
  }
}
