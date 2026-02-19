// ============================================================
// Prompt Matcher — Profile-Aware Scoring Engine
// ============================================================
// Scores prompts against the user's cognitive profile to surface
// the most relevant prompts and reduce cognitive load.

import type {
  CognitiveProfile,
  SubscriptionTier,
  PromptTemplate,
  ProfileMatchRule,
  NeurodivergentCondition,
} from '@/types';

export interface ScoredPrompt {
  prompt: PromptTemplate;
  score: number;
  matchReasons: string[];
  isLocked: boolean;
}

const TIER_HIERARCHY = ['free', 'pro', 'founder', 'team', 'enterprise'];

/**
 * Score and rank prompts based on cognitive profile and tier.
 *
 * Scoring algorithm:
 *   - 30 baseline points (ensures everything has some score)
 *   - Up to 40 points for condition matching (dyslexia, ADHD, etc.)
 *   - Up to 60 points for profile rule matching (cognition, communication)
 *   - Prompts > 1 tier above user are hidden entirely
 *   - Prompts exactly 1 tier above are shown as "locked"
 */
export function scorePrompts(
  prompts: PromptTemplate[],
  profile: CognitiveProfile | null,
  tier: SubscriptionTier,
): ScoredPrompt[] {
  const userTierIndex = TIER_HIERARCHY.indexOf(tier);

  return prompts
    .map(prompt => {
      let score = 0;
      const matchReasons: string[] = [];

      // Tier check — hide prompts more than 1 tier above
      const promptTierIndex = TIER_HIERARCHY.indexOf(prompt.tier);
      const isLocked = promptTierIndex > userTierIndex;
      if (promptTierIndex > userTierIndex + 1) {
        return null; // too far above, don't show
      }

      if (!profile) {
        // No profile: flat score, show everything accessible
        return { prompt, score: 50, matchReasons: ['General prompt'], isLocked };
      }

      const userConditions = profile.identity.conditions;

      // --- Pass 1: Condition filtering ---

      // Hard exclude
      if (prompt.excludeConditions?.some(c => userConditions.includes(c))) {
        return null;
      }

      // Condition relevance boost (up to 40 points)
      if (prompt.relevantConditions.length > 0) {
        const overlap = prompt.relevantConditions.filter(c =>
          userConditions.includes(c),
        );
        if (overlap.length > 0) {
          const conditionScore = Math.min(
            (overlap.length / prompt.relevantConditions.length) * 40,
            40,
          );
          score += conditionScore;
          matchReasons.push(`Matches: ${overlap.join(', ')}`);
        } else {
          // Has conditions listed but none match — penalize
          score -= 15;
        }
      }

      // --- Pass 2: Profile rule scoring (up to 60 points) ---
      let ruleScore = 0;
      for (const rule of prompt.profileMatchRules) {
        const value = getNestedValue(
          profile as unknown as Record<string, unknown>,
          rule.field,
        );
        if (evaluateRule(value, rule)) {
          ruleScore += rule.weight * 0.6;
          matchReasons.push(`Profile: ${rule.field}`);
        }
      }
      score += Math.min(ruleScore, 60);

      // Baseline so everything has some score
      score = Math.max(score + 30, 0);
      score = Math.min(Math.round(score), 100);

      return { prompt, score, matchReasons, isLocked };
    })
    .filter((item): item is ScoredPrompt => item !== null)
    .sort((a, b) => b.score - a.score);
}

/**
 * Get the top N recommended prompts for the EmptyState.
 * Returns only unlocked, highest-scoring prompts.
 */
export function getRecommendedPrompts(
  prompts: PromptTemplate[],
  profile: CognitiveProfile | null,
  tier: SubscriptionTier,
  limit: number = 4,
): PromptTemplate[] {
  const scored = scorePrompts(prompts, profile, tier);
  return scored
    .filter(s => !s.isLocked)
    .slice(0, limit)
    .map(s => s.prompt);
}

/**
 * Filter prompts by persona and category, then score.
 */
export function filterAndScorePrompts(
  prompts: PromptTemplate[],
  profile: CognitiveProfile | null,
  tier: SubscriptionTier,
  options: {
    persona?: string | null;
    category?: string | null;
    search?: string | null;
  } = {},
): ScoredPrompt[] {
  let filtered = prompts;

  if (options.persona) {
    filtered = filtered.filter(p => p.persona === options.persona);
  }

  if (options.category) {
    filtered = filtered.filter(p => p.category === options.category);
  }

  if (options.search) {
    const q = options.search.toLowerCase();
    filtered = filtered.filter(
      p =>
        p.shortLabel.toLowerCase().includes(q) ||
        p.tags.some(t => t.includes(q)) ||
        p.description?.toLowerCase().includes(q) ||
        p.text.toLowerCase().includes(q),
    );
  }

  return scorePrompts(filtered, profile, tier);
}

// --- Internal helpers ---

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce((current: unknown, key) => {
    if (
      current &&
      typeof current === 'object' &&
      key in (current as Record<string, unknown>)
    ) {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj as unknown);
}

function evaluateRule(value: unknown, rule: ProfileMatchRule): boolean {
  // Array operations (for conditions like identity.conditions)
  if (rule.condition === 'includes') {
    return (
      Array.isArray(value) && value.includes(rule.value as NeurodivergentCondition)
    );
  }
  if (rule.condition === 'excludes') {
    return (
      Array.isArray(value) && !value.includes(rule.value as NeurodivergentCondition)
    );
  }

  // String equality
  if (rule.condition === 'eq' && typeof value === 'string') {
    return value === rule.value;
  }

  // Numeric comparisons
  if (typeof value !== 'number' || typeof rule.value !== 'number') return false;
  switch (rule.condition) {
    case 'gt':
      return value > rule.value;
    case 'lt':
      return value < rule.value;
    case 'gte':
      return value >= rule.value;
    case 'lte':
      return value <= rule.value;
    case 'eq':
      return value === rule.value;
    default:
      return false;
  }
}
