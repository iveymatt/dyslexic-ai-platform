// ============================================================
// DYSLEXIC AI PLATFORM — Core Type Definitions
// ============================================================

// --- Subscription & Licensing ---

export type SubscriptionTier = 'free' | 'pro' | 'founder' | 'team' | 'enterprise';

export interface TierConfig {
  id: SubscriptionTier;
  name: string;
  monthlyPrice: number;        // cents
  annualPrice: number;          // cents
  tokenLimit: number;           // per month
  agentAccess: 'basic' | 'standard' | 'all' | 'custom';
  maxProfiles: number;
  maxSeats: number;
  features: string[];
  stripePriceId?: string;
  stripeAnnualPriceId?: string;
}

// --- User ---

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  tier: SubscriptionTier;
  organizationId?: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  createdAt: string;
  updatedAt: string;
}

// --- Cognitive Profile ---

export type NeurodivergentCondition =
  | 'dyslexia'
  | 'adhd'
  | 'autism'
  | 'dyscalculia'
  | 'dysgraphia'
  | 'dyspraxia'
  | 'tourettes'
  | 'ocd'
  | 'anxiety'
  | 'depression'
  | 'bipolar'
  | 'ptsd'
  | 'other';

export interface CognitiveProfile {
  version: '1.0';
  id: string;
  userId: string;

  // Identity
  identity: {
    displayName: string;
    pronouns?: string;
    conditions: NeurodivergentCondition[];
    selfDescription?: string;
  };

  // Cognitive dimensions (0-100 scales)
  cognition: {
    processingStyle: {
      visual: number;
      auditory: number;
      kinesthetic: number;
      readingWriting: number;
    };
    thinkingPattern: {
      linear: number;
      lateral: number;
      abstract: number;
      concrete: number;
    };
    attentionProfile: {
      sustained: number;
      selective: number;
      divided: number;
      hyperfocus: number;
    };
    memoryProfile: {
      working: number;
      longTerm: number;
      procedural: number;
      episodic: number;
    };
    energyPattern: {
      peakHours: number[];       // 0-23
      crashHours: number[];      // 0-23
      averageStamina: number;    // 0-100
    };
  };

  // Communication preferences
  communication: {
    inputPreference: 'voice' | 'text' | 'mixed';
    outputPreference: 'voice' | 'text' | 'mixed';
    tone: 'formal' | 'casual' | 'direct' | 'gentle';
    detailLevel: 'minimal' | 'moderate' | 'comprehensive';
    structurePreference: 'bullets' | 'paragraphs' | 'visual' | 'mixed';
    jargonTolerance: number;     // 0-100
  };

  // Accessibility
  accessibility: {
    fontSize: number;
    fontFamily: string;
    lineSpacing: number;
    letterSpacing: number;
    colorScheme: string;
    ttsEnabled: boolean;
    ttsSpeed: number;
    voiceInputEnabled: boolean;
    reducedMotion: boolean;
    readingGuide: boolean;
  };

  // Agent preferences
  agentPreferences: {
    defaultMode: string;
    defaultAgent: string;
    agentPersonality: 'supportive' | 'direct' | 'challenging';
    responseLength: 'brief' | 'standard' | 'detailed';
  };

  // Licensing flags
  licensing: {
    exportable: boolean;
    shareable: boolean;
    installableByAgents: boolean;
    organizationId?: string;
  };

  // Metadata
  metadata: {
    createdAt: string;
    updatedAt: string;
    assessmentVersion: string;
    completionPercentage: number;
    source: 'assessment' | 'imported' | 'api';
  };
}

// --- Agent Definitions ---

export type AgentCategory =
  | 'thinking'
  | 'productivity'
  | 'writing'
  | 'coaching'
  | 'analysis'
  | 'custom';

export interface AdaptationRule {
  profileField: string;         // dot-path e.g. "cognition.thinkingPattern.lateral"
  condition: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
  threshold: number;
  promptModifier: string;       // injected into system prompt when condition met
}

export interface AgentDefinition {
  id: string;
  name: string;
  description: string;
  version: string;
  category: AgentCategory;
  icon: string;

  // Execution config
  systemPrompt: string;
  modelPreference: string;      // provider:model e.g. "openai:gpt-4o"
  temperature: number;
  maxTokens: number;

  // Profile integration
  profileFields: string[];
  adaptationRules: AdaptationRule[];

  // Licensing
  tier: SubscriptionTier;
  isCustom: boolean;
  creatorId?: string;
  isPublished: boolean;

  // Cost tracking
  tokenCostMultiplier: number;
  avgTokensPerInteraction: number;
}

// --- Chat & Messages ---

export interface ChatMessage {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agentId?: string;
  modelUsed?: string;
  tokensUsed?: {
    input: number;
    output: number;
    total: number;
  };
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  agentId: string;
  profileId?: string;
  messages: ChatMessage[];
  totalTokens: number;
  createdAt: string;
  updatedAt: string;
}

// --- Usage Tracking ---

export interface UsageRecord {
  id: string;
  userId: string;
  agentId: string;
  chatId: string;
  modelUsed: string;
  tokensInput: number;
  tokensOutput: number;
  tokensTotal: number;
  estimatedCost: number;        // in cents
  timestamp: string;
}

export interface UsageSummary {
  userId: string;
  period: string;               // YYYY-MM
  totalTokens: number;
  totalCost: number;
  tokenLimit: number;
  percentUsed: number;
  byAgent: Record<string, number>;
  byModel: Record<string, number>;
  conversationCount: number;
}

// --- Analytics Events ---

export type AnalyticsEvent =
  | 'chat_started'
  | 'chat_completed'
  | 'agent_switched'
  | 'voice_input_used'
  | 'tts_used'
  | 'profile_created'
  | 'profile_updated'
  | 'profile_exported'
  | 'tier_upgraded'
  | 'tier_downgraded'
  | 'usage_limit_hit'
  | 'feature_used';

export interface AnalyticsPayload {
  event: AnalyticsEvent;
  userId: string;
  properties: Record<string, unknown>;
  timestamp: string;
}

// --- Prompt Library ---

export type PromptPersona =
  | 'individual'
  | 'student'
  | 'entrepreneur'
  | 'professional'
  | 'parent'
  | 'teacher'
  | 'caretaker'
  | 'advocate';

export type PromptCategory =
  | 'thinking'
  | 'writing'
  | 'productivity'
  | 'coaching'
  | 'analysis'
  | 'communication'
  | 'self-advocacy'
  | 'daily-life';

export interface ProfileMatchRule {
  field: string;
  condition: 'gt' | 'lt' | 'eq' | 'gte' | 'lte' | 'includes' | 'excludes';
  value: number | string;
  weight: number;
}

export interface PromptTemplate {
  id: string;
  text: string;
  shortLabel: string;
  description?: string;

  persona: PromptPersona;
  category: PromptCategory;
  tags: string[];

  relevantConditions: NeurodivergentCondition[];
  excludeConditions?: NeurodivergentCondition[];
  profileMatchRules: ProfileMatchRule[];

  suggestedAgentId?: string;
  tier: SubscriptionTier;

  icon: string;
  source?: 'curated' | 'community' | 'generated';
  popularity?: number;
  createdAt: string;
  updatedAt: string;
}

// --- LLM Provider Abstraction ---

export interface LLMProvider {
  id: string;
  name: string;
  models: LLMModel[];
}

export interface LLMModel {
  id: string;
  name: string;
  providerId: string;
  inputCostPer1M: number;      // cents
  outputCostPer1M: number;     // cents
  maxContextTokens: number;
  supportsStreaming: boolean;
  supportsVision: boolean;
  supportsFunctionCalling: boolean;
}

export interface LLMRequest {
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  userId: string;
  agentId: string;
}

export interface LLMResponse {
  content: string;
  model: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  finishReason: string;
  latencyMs: number;
}
