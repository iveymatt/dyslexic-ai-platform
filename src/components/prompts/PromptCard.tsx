'use client';

import type { PromptTemplate } from '@/types';

interface PromptCardProps {
  prompt: PromptTemplate;
  isLocked: boolean;
  isFavorite: boolean;
  onUse: (text: string) => void;
  onToggleFavorite: (id: string) => void;
}

export function PromptCard({ prompt, isLocked, isFavorite, onUse, onToggleFavorite }: PromptCardProps) {
  return (
    <div
      className={`group relative rounded-lg border p-3 transition-all ${
        isLocked
          ? 'border-[#2a2a4a]/50 bg-[#0f0f1e] opacity-60'
          : 'border-[#2a2a4a] bg-[#1a1a2e] hover:border-[#ff66cc]/40 cursor-pointer'
      }`}
      onClick={() => !isLocked && onUse(prompt.text)}
    >
      <div className="flex items-start gap-2.5">
        <span className="text-lg flex-shrink-0 mt-0.5">{prompt.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-sm font-medium text-gray-200 group-hover:text-white transition-colors truncate">
              {prompt.shortLabel}
            </span>
            {isLocked && (
              <span className="text-[10px] px-1 py-0.5 rounded bg-[#2a2a4a] text-gray-500 flex-shrink-0">
                🔒 {prompt.tier}
              </span>
            )}
          </div>
          {prompt.description && (
            <p className="text-xs text-gray-500 line-clamp-2">{prompt.description}</p>
          )}
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#252540] text-gray-400 capitalize">
              {prompt.persona}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#252540] text-gray-400 capitalize">
              {prompt.category}
            </span>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(prompt.id);
          }}
          className={`flex-shrink-0 text-sm p-1 rounded transition-colors ${
            isFavorite
              ? 'text-[#ff66cc]'
              : 'text-gray-600 opacity-0 group-hover:opacity-100 hover:text-[#ff66cc]'
          }`}
          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          {isFavorite ? '★' : '☆'}
        </button>
      </div>
    </div>
  );
}
