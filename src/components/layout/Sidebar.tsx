'use client';

import Link from 'next/link';
import { useAppStore } from '@/stores/app-store';

export function Sidebar() {
  const {
    chatSessions,
    currentChatId,
    currentAgentId,
    agents,
    tier,
    usage,
    sidebarOpen,
    cognitiveProfile,
    promptLibraryOpen,
    createChat,
    setCurrentChat,
    setCurrentAgent,
    deleteChat,
    setSidebarOpen,
    setPromptLibraryOpen,
  } = useAppStore();

  if (!sidebarOpen) return null;

  const currentAgent = agents.find(a => a.id === currentAgentId);
  const usagePercent = usage?.percentUsed ?? 0;

  return (
    <aside className="w-72 h-screen flex flex-col bg-[#0f0f1e] border-r border-[#2a2a4a] flex-shrink-0">
      {/* Header */}
      <div className="p-4 border-b border-[#2a2a4a]">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-semibold gradient-text">Dyslexic AI</h1>
          <button
            onClick={() => setSidebarOpen(false)}
            className="text-gray-500 hover:text-gray-300 p-1"
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>
        <button
          onClick={() => createChat()}
          className="w-full py-2.5 px-4 rounded-lg gradient-primary text-white font-medium hover:opacity-90 transition-opacity"
        >
          + New Conversation
        </button>
      </div>

      {/* Agent Selector */}
      <div className="p-4 border-b border-[#2a2a4a]">
        <label className="text-xs text-gray-400 uppercase tracking-wider mb-2 block">
          Active Agent
        </label>
        <select
          value={currentAgentId}
          onChange={(e) => setCurrentAgent(e.target.value)}
          className="w-full bg-[#1a1a2e] border border-[#2a2a4a] rounded-lg px-3 py-2 text-sm text-gray-200 focus:border-[#ff66cc] outline-none"
        >
          {agents.map(agent => (
            <option key={agent.id} value={agent.id}>
              {agent.icon} {agent.name}
            </option>
          ))}
        </select>
        {currentAgent && (
          <p className="text-xs text-gray-500 mt-1.5">{currentAgent.description}</p>
        )}
      </div>

      {/* Cognitive Profile */}
      <div className="p-4 border-b border-[#2a2a4a]">
        <label className="text-xs text-gray-400 uppercase tracking-wider mb-2 block">
          Cognitive Profile
        </label>
        {cognitiveProfile ? (
          <div className="bg-[#1a1a2e] rounded-lg border border-[#2a2a4a] p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-200 font-medium">
                {cognitiveProfile.identity.displayName || 'Profile'}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#19ef22]/10 text-[#19ef22] border border-[#19ef22]/30">
                Active
              </span>
            </div>
            {cognitiveProfile.identity.conditions.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {cognitiveProfile.identity.conditions.slice(0, 3).map(c => (
                  <span key={c} className="text-[10px] px-1.5 py-0.5 rounded bg-[#ff66cc]/10 text-[#ff66cc] capitalize">
                    {c}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-500">
                {cognitiveProfile.metadata.completionPercentage}% complete
              </span>
              <Link
                href="/assessment"
                className="text-[10px] text-[#66ccff] hover:text-[#88ddff] transition-colors"
              >
                Edit →
              </Link>
            </div>
          </div>
        ) : (
          <Link
            href="/assessment"
            className="flex items-center gap-2 w-full py-2.5 px-3 rounded-lg border border-dashed border-[#ff66cc]/40 text-sm text-[#ff66cc] hover:bg-[#ff66cc]/5 hover:border-[#ff66cc] transition-all"
          >
            <span>🧠</span>
            <span>Create Your Profile</span>
          </Link>
        )}
      </div>

      {/* Prompt Library */}
      <div className="px-4 py-3 border-b border-[#2a2a4a]">
        <button
          onClick={() => setPromptLibraryOpen(!promptLibraryOpen)}
          className={`flex items-center gap-2 w-full py-2.5 px-3 rounded-lg border text-sm transition-all ${
            promptLibraryOpen
              ? 'bg-[#ff66cc]/10 text-[#ff66cc] border-[#ff66cc]/40'
              : 'bg-[#1a1a2e] text-gray-300 border-[#2a2a4a] hover:border-[#ff66cc]/30 hover:text-white'
          }`}
        >
          <span>📋</span>
          <span>Prompt Library</span>
          <span className="ml-auto text-[10px] text-gray-500">50 prompts</span>
        </button>
      </div>

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto p-2">
        <div className="text-xs text-gray-500 uppercase tracking-wider px-2 py-1 mb-1">
          Recent Chats
        </div>
        {chatSessions.length === 0 ? (
          <div className="text-sm text-gray-600 px-3 py-4 text-center">
            No conversations yet.
            <br />
            Start one above.
          </div>
        ) : (
          chatSessions.map(chat => (
            <div
              key={chat.id}
              className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer mb-0.5 transition-colors ${
                chat.id === currentChatId
                  ? 'bg-[#252540] text-white'
                  : 'text-gray-400 hover:bg-[#1a1a2e] hover:text-gray-200'
              }`}
              onClick={() => setCurrentChat(chat.id)}
            >
              <span className="text-sm truncate flex-1">{chat.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteChat(chat.id);
                }}
                className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 ml-2 text-xs"
                aria-label="Delete chat"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>

      {/* Usage & Tier */}
      <div className="p-4 border-t border-[#2a2a4a]">
        {/* Usage bar */}
        <div className="mb-3">
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>Usage</span>
            <span>{usagePercent}%</span>
          </div>
          <div className="w-full bg-[#1a1a2e] rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full transition-all ${
                usagePercent >= 90
                  ? 'bg-red-500'
                  : usagePercent >= 75
                    ? 'bg-yellow-500'
                    : 'bg-[#19ef22]'
              }`}
              style={{ width: `${Math.min(usagePercent, 100)}%` }}
            />
          </div>
        </div>

        {/* Tier badge */}
        <div className="flex items-center justify-between">
          <span className="text-xs px-2 py-0.5 rounded-full bg-[#1a1a2e] border border-[#2a2a4a] text-gray-300 uppercase tracking-wider">
            {tier}
          </span>
          {tier === 'free' && (
            <a
              href="/pricing"
              className="text-xs text-[#ff66cc] hover:text-[#ff88dd] transition-colors"
            >
              Upgrade →
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}
