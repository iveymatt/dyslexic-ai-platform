// ============================================================
// Global App Store (Zustand)
// ============================================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ChatSession,
  ChatMessage,
  CognitiveProfile,
  AgentDefinition,
  SubscriptionTier,
  UsageSummary,
  PromptPersona,
  PromptCategory,
} from '@/types';

interface AppState {
  // Auth
  userId: string;
  userEmail: string;
  tier: SubscriptionTier;
  isAuthenticated: boolean;

  // Chat
  chatSessions: ChatSession[];
  currentChatId: string | null;
  isLoading: boolean;

  // Agent
  currentAgentId: string;
  agents: Omit<AgentDefinition, 'systemPrompt'>[];

  // Profile
  cognitiveProfile: CognitiveProfile | null;

  // Usage
  usage: UsageSummary | null;

  // UI
  sidebarOpen: boolean;
  settingsOpen: boolean;

  // Prompt Library
  promptLibraryOpen: boolean;
  promptSearchQuery: string;
  promptPersonaFilter: PromptPersona | null;
  promptCategoryFilter: PromptCategory | null;
  favoritePromptIds: string[];

  // Accessibility
  accessibility: {
    fontSize: number;
    fontFamily: string;
    lineSpacing: number;
    colorScheme: string;
    ttsEnabled: boolean;
    ttsSpeed: number;
    voiceInputEnabled: boolean;
  };

  // Actions
  setUser: (id: string, email: string, tier: SubscriptionTier) => void;
  setTier: (tier: SubscriptionTier) => void;
  logout: () => void;

  createChat: (agentId?: string) => string;
  setCurrentChat: (chatId: string | null) => void;
  addMessage: (chatId: string, message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  deleteChat: (chatId: string) => void;
  setLoading: (loading: boolean) => void;

  setCurrentAgent: (agentId: string) => void;
  setAgents: (agents: Omit<AgentDefinition, 'systemPrompt'>[]) => void;

  setProfile: (profile: CognitiveProfile | null) => void;
  setUsage: (usage: UsageSummary) => void;

  setSidebarOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  updateAccessibility: (settings: Partial<AppState['accessibility']>) => void;

  setPromptLibraryOpen: (open: boolean) => void;
  setPromptSearchQuery: (query: string) => void;
  setPromptPersonaFilter: (persona: PromptPersona | null) => void;
  setPromptCategoryFilter: (category: PromptCategory | null) => void;
  toggleFavoritePrompt: (promptId: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Auth defaults
      userId: 'demo-user',
      userEmail: '',
      tier: 'free',
      isAuthenticated: false,

      // Chat defaults
      chatSessions: [],
      currentChatId: null,
      isLoading: false,

      // Agent defaults
      currentAgentId: 'think-out-loud',
      agents: [],

      // Profile
      cognitiveProfile: null,

      // Usage
      usage: null,

      // UI
      sidebarOpen: true,
      settingsOpen: false,

      // Prompt Library
      promptLibraryOpen: false,
      promptSearchQuery: '',
      promptPersonaFilter: null,
      promptCategoryFilter: null,
      favoritePromptIds: [],

      // Accessibility defaults (dyslexia-friendly)
      accessibility: {
        fontSize: 18,
        fontFamily: 'system-ui',
        lineSpacing: 1.6,
        colorScheme: 'dark',
        ttsEnabled: false,
        ttsSpeed: 1.0,
        voiceInputEnabled: true,
      },

      // Auth actions
      setUser: (id, email, tier) => set({ userId: id, userEmail: email, tier, isAuthenticated: true }),
      setTier: (tier) => set({ tier }),
      logout: () => set({ userId: 'demo-user', userEmail: '', tier: 'free', isAuthenticated: false }),

      // Chat actions
      createChat: (agentId) => {
        const id = `chat-${Date.now()}`;
        const state = get();
        const newChat: ChatSession = {
          id,
          userId: state.userId,
          title: 'New Conversation',
          agentId: agentId || state.currentAgentId,
          messages: [],
          totalTokens: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set({
          chatSessions: [newChat, ...state.chatSessions],
          currentChatId: id,
        });
        return id;
      },

      setCurrentChat: (chatId) => set({ currentChatId: chatId }),

      addMessage: (chatId, message) => {
        const content = message.content || '';
        const msg: ChatMessage = {
          ...message,
          content,
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
        };
        set(state => ({
          chatSessions: state.chatSessions.map(chat => {
            if (chat.id !== chatId) return chat;
            const messages = [...chat.messages, msg];
            return {
              ...chat,
              messages,
              totalTokens: chat.totalTokens + (message.tokensUsed?.total || 0),
              updatedAt: new Date().toISOString(),
              title: chat.messages.length === 0 && message.role === 'user' && content
                ? content.slice(0, 60) + (content.length > 60 ? '...' : '')
                : chat.title,
            };
          }),
        }));
      },

      deleteChat: (chatId) => set(state => ({
        chatSessions: state.chatSessions.filter(c => c.id !== chatId),
        currentChatId: state.currentChatId === chatId ? null : state.currentChatId,
      })),

      setLoading: (loading) => set({ isLoading: loading }),

      setCurrentAgent: (agentId) => set({ currentAgentId: agentId }),
      setAgents: (agents) => set({ agents }),

      setProfile: (profile) => set({ cognitiveProfile: profile }),
      setUsage: (usage) => set({ usage }),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
      updateAccessibility: (settings) => set(state => ({
        accessibility: { ...state.accessibility, ...settings },
      })),

      setPromptLibraryOpen: (open) => set({ promptLibraryOpen: open }),
      setPromptSearchQuery: (query) => set({ promptSearchQuery: query }),
      setPromptPersonaFilter: (persona) => set({ promptPersonaFilter: persona }),
      setPromptCategoryFilter: (category) => set({ promptCategoryFilter: category }),
      toggleFavoritePrompt: (promptId) => set(state => ({
        favoritePromptIds: state.favoritePromptIds.includes(promptId)
          ? state.favoritePromptIds.filter(id => id !== promptId)
          : [...state.favoritePromptIds, promptId],
      })),
    }),
    {
      name: 'dyslexic-ai-store',
      version: 3, // v3: added prompt library favorites
      partialize: (state) => ({
        accessibility: state.accessibility,
        currentAgentId: state.currentAgentId,
        cognitiveProfile: state.cognitiveProfile,
        favoritePromptIds: state.favoritePromptIds,
        chatSessions: state.chatSessions.slice(0, 50).map(chat => ({
          ...chat,
          // Sanitize messages on persist — strip any with missing content
          messages: (chat.messages || []).filter(m => m && typeof m.content === 'string'),
        })),
      }),
      migrate: () => {
        // Migration from any older version: return clean state
        return {};
      },
    },
  ),
);
