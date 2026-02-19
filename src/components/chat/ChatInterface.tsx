'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAppStore } from '@/stores/app-store';
import { VoiceInput } from './VoiceInput';
import { MessageBubble } from './MessageBubble';
import { UsageBanner } from './UsageBanner';
import { PromptLibraryPanel } from '../prompts/PromptLibraryPanel';
import { SEED_PROMPTS } from '@/lib/prompts/definitions';
import { getRecommendedPrompts } from '@/lib/prompts/matcher';
import type { CognitiveProfile, SubscriptionTier } from '@/types';

export function ChatInterface() {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    chatSessions,
    currentChatId,
    currentAgentId,
    isLoading,
    agents,
    tier,
    cognitiveProfile,
    sidebarOpen,
    promptLibraryOpen,
    createChat,
    addMessage,
    setLoading,
    setSidebarOpen,
    setPromptLibraryOpen,
  } = useAppStore();

  const currentChat = chatSessions.find(c => c.id === currentChatId);
  const currentAgent = agents.find(a => a.id === currentAgentId);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat?.messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const sendMessage = useCallback(async (text: string) => {
    const messageText = text.trim();
    if (!messageText || isLoading) return;

    let chatId = currentChatId;
    if (!chatId) {
      chatId = createChat(currentAgentId);
    }

    // Add user message
    addMessage(chatId, {
      chatId,
      role: 'user',
      content: messageText,
    });

    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          agentId: currentAgentId,
          chatId,
          chatHistory: currentChat?.messages || [],
          userId: useAppStore.getState().userId,
          tier,
          profileData: cognitiveProfile,
        }),
      });

      if (response.status === 429) {
        await response.json();
        addMessage(chatId, {
          chatId,
          role: 'assistant',
          content: `You've reached your monthly usage limit. [Upgrade your plan](/pricing) to continue using Dyslexic AI.`,
        });
        return;
      }

      const data = await response.json();

      addMessage(chatId, {
        chatId,
        role: 'assistant',
        content: data.content || 'I received your message but had trouble generating a response. Please try again.',
        agentId: currentAgentId,
        modelUsed: data.model,
        tokensUsed: data.usage,
      });
    } catch (error) {
      console.error('Chat error:', error);
      addMessage(chatId, {
        chatId,
        role: 'assistant',
        content: 'Something went wrong. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }, [currentChatId, currentAgentId, isLoading, currentChat?.messages, tier, cognitiveProfile, addMessage, createChat, setLoading]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleVoiceResult = (transcript: string) => {
    setInput(prev => prev + (prev ? ' ' : '') + transcript);
  };

  const handlePromptUse = useCallback((text: string) => {
    setPromptLibraryOpen(false);
    sendMessage(text);
  }, [sendMessage, setPromptLibraryOpen]);

  return (
    <div className="flex h-screen flex-1">
      <div className="flex flex-col flex-1">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a4a] bg-[#0f0f1e]/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          {!sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(true)}
              className="text-gray-400 hover:text-white p-1"
              aria-label="Open sidebar"
            >
              ☰
            </button>
          )}
          <div>
            <h2 className="text-sm font-medium text-gray-200">
              {currentAgent?.icon} {currentAgent?.name || 'Think Out Loud'}
            </h2>
            <p className="text-xs text-gray-500">
              {currentAgent?.description || 'Explore ideas through dialogue'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPromptLibraryOpen(!promptLibraryOpen)}
            className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded border transition-colors ${
              promptLibraryOpen
                ? 'bg-[#ff66cc]/20 text-[#ff66cc] border-[#ff66cc]/40'
                : 'bg-[#1a1a2e] text-gray-400 border-[#2a2a4a] hover:border-[#ff66cc]/40 hover:text-gray-200'
            }`}
            title="Open prompt library"
          >
            <span>📋</span>
            <span>Prompts</span>
          </button>
          <span className="text-xs px-2 py-0.5 rounded bg-[#1a1a2e] text-gray-400 border border-[#2a2a4a]">
            {currentAgent?.category || 'thinking'}
          </span>
          {cognitiveProfile ? (
            <Link
              href="/assessment"
              className="flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-[#19ef22]/10 text-[#19ef22] border border-[#19ef22]/30 hover:bg-[#19ef22]/20 transition-colors"
              title="Cognitive profile active — click to edit"
            >
              <span>🧠</span>
              <span>{cognitiveProfile.identity.displayName || 'Profile'}</span>
            </Link>
          ) : (
            <Link
              href="/assessment"
              className="flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-[#ff66cc]/10 text-[#ff66cc] border border-[#ff66cc]/30 hover:bg-[#ff66cc]/20 transition-colors animate-pulse"
              title="Set up your cognitive profile for personalized responses"
            >
              <span>🧠</span>
              <span>Set Up Profile</span>
            </Link>
          )}
        </div>
      </header>

      {/* Usage warning banner */}
      <UsageBanner />

      {/* Messages area */}
      <main className="flex-1 overflow-y-auto px-4 py-6">
        {(!currentChat || currentChat.messages.length === 0) ? (
          <EmptyState
            agentName={currentAgent?.name}
            agentIcon={currentAgent?.icon}
            hasProfile={!!cognitiveProfile}
            onPromptClick={sendMessage}
            profile={cognitiveProfile}
            tier={tier}
          />
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {currentChat.messages.map(message => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {isLoading && (
              <div className="flex gap-2 items-center text-gray-400 pl-4">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#ff66cc] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-[#ff66cc] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-[#ff66cc] animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-sm">Thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </main>

      {/* Input area */}
      <footer className="border-t border-[#2a2a4a] bg-[#0f0f1e]/80 backdrop-blur-sm p-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-2 bg-[#1a1a2e] rounded-xl border border-[#2a2a4a] p-2 focus-within:border-[#ff66cc] transition-colors">
            <VoiceInput onResult={handleVoiceResult} />
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type or speak your thoughts..."
              rows={1}
              className="flex-1 bg-transparent border-none outline-none resize-none text-gray-200 placeholder-gray-600 text-base py-2 px-2"
              style={{ lineHeight: '1.5' }}
              disabled={isLoading}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isLoading}
              className="p-2.5 rounded-lg gradient-primary text-white disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-opacity flex-shrink-0"
              aria-label="Send message"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
          <p className="text-xs text-gray-600 text-center mt-2">
            Dyslexic AI is designed for neurodivergent thinkers. Your data stays private.
          </p>
        </div>
      </footer>
      </div>

      {/* Prompt Library Panel */}
      <PromptLibraryPanel
        isOpen={promptLibraryOpen}
        onClose={() => setPromptLibraryOpen(false)}
        onUsePrompt={handlePromptUse}
        profile={cognitiveProfile}
        tier={tier}
      />
    </div>
  );
}

function EmptyState({ agentName, agentIcon, hasProfile, onPromptClick, profile, tier }: {
  agentName?: string;
  agentIcon?: string;
  hasProfile: boolean;
  onPromptClick: (text: string) => void;
  profile: CognitiveProfile | null;
  tier: SubscriptionTier;
}) {
  // Get profile-aware recommended prompts
  const recommended = getRecommendedPrompts(SEED_PROMPTS, profile, tier, 4);

  // Fallback prompts if matcher returns fewer than 4
  const fallbackTexts = [
    { id: 'fb-1', text: 'Help me think through a big decision', shortLabel: 'Think through a big decision', icon: '💭' },
    { id: 'fb-2', text: 'Break down this task into steps', shortLabel: 'Break down a task into steps', icon: '📋' },
    { id: 'fb-3', text: 'I have an idea — help me stress-test it', shortLabel: 'Stress-test an idea', icon: '🎯' },
    { id: 'fb-4', text: 'Clean up this messy writing', shortLabel: 'Clean up messy writing', icon: '✍\uFE0F' },
  ];

  const displayPrompts = recommended.length >= 4
    ? recommended.map(p => ({ id: p.id, text: p.text, shortLabel: p.shortLabel, icon: p.icon }))
    : [
        ...recommended.map(p => ({ id: p.id, text: p.text, shortLabel: p.shortLabel, icon: p.icon })),
        ...fallbackTexts.slice(0, 4 - recommended.length),
      ];

  return (
    <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto text-center px-4">
      <div className="text-5xl mb-4">{agentIcon || '💭'}</div>
      <h2 className="text-2xl font-semibold gradient-text mb-2">
        {agentName || 'Think Out Loud'}
      </h2>
      <p className="text-gray-400 mb-6 leading-relaxed">
        Your AI thinking partner, designed for brains that work differently.
        <br />
        Speak or type &mdash; I&apos;ll adapt to how you think.
      </p>

      {/* Profile CTA — show when no profile exists */}
      {!hasProfile && (
        <Link
          href="/assessment"
          className="flex items-center gap-3 w-full mb-6 px-4 py-3 rounded-xl border border-dashed border-[#ff66cc]/40 bg-[#ff66cc]/5 hover:bg-[#ff66cc]/10 hover:border-[#ff66cc] transition-all group"
        >
          <span className="text-2xl">🧠</span>
          <div className="text-left">
            <div className="text-sm font-medium text-[#ff66cc] group-hover:text-white transition-colors">
              Set Up Your Cognitive Profile
            </div>
            <div className="text-xs text-gray-500">
              2-minute assessment &mdash; personalize how AI responds to you
            </div>
          </div>
          <span className="ml-auto text-[#ff66cc] text-sm">→</span>
        </Link>
      )}

      {hasProfile && (
        <p className="text-xs text-[#19ef22]/70 mb-4">
          ✨ Prompts personalized for your cognitive profile
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
        {displayPrompts.map((prompt) => (
          <button
            key={prompt.id}
            onClick={() => onPromptClick(prompt.text)}
            className="text-left px-4 py-3 rounded-lg bg-[#1a1a2e] border border-[#2a2a4a] text-sm text-gray-300 hover:border-[#ff66cc] hover:text-white transition-all"
          >
            <span className="mr-1.5">{prompt.icon}</span>
            {prompt.shortLabel}
          </button>
        ))}
      </div>
    </div>
  );
}
