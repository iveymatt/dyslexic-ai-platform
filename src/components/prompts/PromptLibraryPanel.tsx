'use client';

import { useState, useMemo } from 'react';
import { useAppStore } from '@/stores/app-store';
import { SEED_PROMPTS, PERSONA_META, CATEGORY_META } from '@/lib/prompts/definitions';
import { filterAndScorePrompts, getRecommendedPrompts } from '@/lib/prompts/matcher';
import { PromptCard } from './PromptCard';
import type { CognitiveProfile, SubscriptionTier, PromptPersona, PromptCategory } from '@/types';

interface PromptLibraryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onUsePrompt: (text: string) => void;
  profile: CognitiveProfile | null;
  tier: SubscriptionTier;
}

export function PromptLibraryPanel({ isOpen, onClose, onUsePrompt, profile, tier }: PromptLibraryPanelProps) {
  const {
    promptSearchQuery,
    promptPersonaFilter,
    promptCategoryFilter,
    favoritePromptIds,
    setPromptSearchQuery,
    setPromptPersonaFilter,
    setPromptCategoryFilter,
    toggleFavoritePrompt,
  } = useAppStore();

  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // Recommended prompts (top 5)
  const recommended = useMemo(
    () => (profile ? getRecommendedPrompts(SEED_PROMPTS, profile, tier, 5) : []),
    [profile, tier],
  );

  // Filtered + scored prompts
  const scored = useMemo(() => {
    const base = showFavoritesOnly
      ? SEED_PROMPTS.filter(p => favoritePromptIds.includes(p.id))
      : SEED_PROMPTS;

    return filterAndScorePrompts(base, profile, tier, {
      persona: promptPersonaFilter,
      category: promptCategoryFilter,
      search: promptSearchQuery || null,
    });
  }, [profile, tier, promptPersonaFilter, promptCategoryFilter, promptSearchQuery, showFavoritesOnly, favoritePromptIds]);

  // Available categories for current persona filter
  const availableCategories = useMemo(() => {
    const filtered = promptPersonaFilter
      ? SEED_PROMPTS.filter(p => p.persona === promptPersonaFilter)
      : SEED_PROMPTS;
    return Array.from(new Set(filtered.map(p => p.category)));
  }, [promptPersonaFilter]);

  const personas = Object.entries(PERSONA_META) as [PromptPersona, typeof PERSONA_META[PromptPersona]][];
  const categories = Object.entries(CATEGORY_META).filter(
    ([key]) => availableCategories.includes(key as PromptCategory),
  ) as [PromptCategory, typeof CATEGORY_META[PromptCategory]][];

  const unlockedCount = scored.filter(s => !s.isLocked).length;
  const lockedCount = scored.filter(s => s.isLocked).length;

  return (
    <div
      className={`h-screen flex-shrink-0 border-l border-[#2a2a4a] bg-[#0f0f1e] flex flex-col transition-all duration-300 ${
        isOpen ? 'w-[380px]' : 'w-0 overflow-hidden border-l-0'
      }`}
      style={{ willChange: 'width' }}
    >
      {isOpen && (
        <>
          {/* Header */}
          <div className="p-4 border-b border-[#2a2a4a] flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold gradient-text">📋 Prompt Library</h2>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-300 p-1 transition-colors"
                aria-label="Close prompt library"
              >
                ✕
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <input
                type="text"
                value={promptSearchQuery}
                onChange={(e) => setPromptSearchQuery(e.target.value)}
                placeholder="Search prompts..."
                className="w-full bg-[#1a1a2e] border border-[#2a2a4a] rounded-lg px-3 py-2 pl-8 text-sm text-gray-200 placeholder-gray-600 focus:border-[#ff66cc] outline-none transition-colors"
              />
              <span className="absolute left-2.5 top-2.5 text-gray-600 text-sm">🔍</span>
            </div>
          </div>

          {/* Filters */}
          <div className="px-4 py-3 border-b border-[#2a2a4a] flex-shrink-0 space-y-2">
            {/* Persona pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
              <button
                onClick={() => { setPromptPersonaFilter(null); setPromptCategoryFilter(null); }}
                className={`flex-shrink-0 text-xs px-2.5 py-1 rounded-full border transition-colors ${
                  !promptPersonaFilter
                    ? 'bg-[#ff66cc]/20 text-[#ff66cc] border-[#ff66cc]/40'
                    : 'bg-[#1a1a2e] text-gray-400 border-[#2a2a4a] hover:border-[#ff66cc]/30'
                }`}
              >
                All
              </button>
              {personas.map(([key, meta]) => (
                <button
                  key={key}
                  onClick={() => {
                    setPromptPersonaFilter(promptPersonaFilter === key ? null : key);
                    setPromptCategoryFilter(null);
                  }}
                  className={`flex-shrink-0 text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    promptPersonaFilter === key
                      ? 'bg-[#ff66cc]/20 text-[#ff66cc] border-[#ff66cc]/40'
                      : 'bg-[#1a1a2e] text-gray-400 border-[#2a2a4a] hover:border-[#ff66cc]/30'
                  }`}
                >
                  {meta.icon} {meta.label}
                </button>
              ))}
            </div>

            {/* Category chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
              <button
                onClick={() => setPromptCategoryFilter(null)}
                className={`flex-shrink-0 text-[10px] px-2 py-0.5 rounded border transition-colors ${
                  !promptCategoryFilter
                    ? 'bg-[#66ccff]/20 text-[#66ccff] border-[#66ccff]/40'
                    : 'bg-[#1a1a2e] text-gray-500 border-[#2a2a4a] hover:border-[#66ccff]/30'
                }`}
              >
                All topics
              </button>
              {categories.map(([key, meta]) => (
                <button
                  key={key}
                  onClick={() => setPromptCategoryFilter(promptCategoryFilter === key ? null : key)}
                  className={`flex-shrink-0 text-[10px] px-2 py-0.5 rounded border transition-colors ${
                    promptCategoryFilter === key
                      ? 'bg-[#66ccff]/20 text-[#66ccff] border-[#66ccff]/40'
                      : 'bg-[#1a1a2e] text-gray-500 border-[#2a2a4a] hover:border-[#66ccff]/30'
                  }`}
                >
                  {meta.icon} {meta.label}
                </button>
              ))}
            </div>

            {/* Favorites toggle */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                  showFavoritesOnly
                    ? 'bg-[#ff66cc]/20 text-[#ff66cc] border-[#ff66cc]/40'
                    : 'bg-[#1a1a2e] text-gray-500 border-[#2a2a4a] hover:border-[#ff66cc]/30'
                }`}
              >
                ★ Favorites {favoritePromptIds.length > 0 && `(${favoritePromptIds.length})`}
              </button>
              <span className="text-[10px] text-gray-600">
                {unlockedCount} prompts{lockedCount > 0 && ` · ${lockedCount} locked`}
              </span>
            </div>
          </div>

          {/* Prompt list */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
            {/* Recommended section */}
            {profile && recommended.length > 0 && !promptPersonaFilter && !promptCategoryFilter && !promptSearchQuery && !showFavoritesOnly && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-xs text-[#19ef22]">✨</span>
                  <span className="text-xs font-medium text-[#19ef22]">Recommended for you</span>
                </div>
                <div className="space-y-1.5">
                  {recommended.map(prompt => (
                    <PromptCard
                      key={`rec-${prompt.id}`}
                      prompt={prompt}
                      isLocked={false}
                      isFavorite={favoritePromptIds.includes(prompt.id)}
                      onUse={onUsePrompt}
                      onToggleFavorite={toggleFavoritePrompt}
                    />
                  ))}
                </div>
                <div className="border-b border-[#2a2a4a] mt-4 mb-2" />
              </div>
            )}

            {/* All prompts (unlocked first, then locked) */}
            {scored.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-3xl mb-2">🔍</div>
                <p className="text-sm text-gray-500">No prompts match your filters.</p>
                <button
                  onClick={() => {
                    setPromptSearchQuery('');
                    setPromptPersonaFilter(null);
                    setPromptCategoryFilter(null);
                    setShowFavoritesOnly(false);
                  }}
                  className="text-xs text-[#ff66cc] hover:text-[#ff88dd] mt-2 transition-colors"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                {/* Unlocked prompts */}
                <div className="space-y-1.5">
                  {scored.filter(s => !s.isLocked).map(({ prompt }) => (
                    <PromptCard
                      key={prompt.id}
                      prompt={prompt}
                      isLocked={false}
                      isFavorite={favoritePromptIds.includes(prompt.id)}
                      onUse={onUsePrompt}
                      onToggleFavorite={toggleFavoritePrompt}
                    />
                  ))}
                </div>

                {/* Locked prompts */}
                {scored.some(s => s.isLocked) && (
                  <div>
                    <div className="flex items-center gap-2 my-3">
                      <div className="flex-1 border-b border-[#2a2a4a]" />
                      <span className="text-[10px] text-gray-600 flex-shrink-0">
                        🔒 Upgrade to unlock
                      </span>
                      <div className="flex-1 border-b border-[#2a2a4a]" />
                    </div>
                    <div className="space-y-1.5">
                      {scored.filter(s => s.isLocked).map(({ prompt }) => (
                        <PromptCard
                          key={prompt.id}
                          prompt={prompt}
                          isLocked={true}
                          isFavorite={favoritePromptIds.includes(prompt.id)}
                          onUse={() => {}} // locked — no action
                          onToggleFavorite={toggleFavoritePrompt}
                        />
                      ))}
                    </div>
                    <a
                      href="/pricing"
                      className="block text-center text-xs text-[#ff66cc] hover:text-[#ff88dd] mt-3 py-2 rounded-lg border border-dashed border-[#ff66cc]/30 hover:bg-[#ff66cc]/5 transition-all"
                    >
                      View Plans →
                    </a>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
