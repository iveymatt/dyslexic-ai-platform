-- ============================================================
-- DYSLEXIC AI PLATFORM — Initial Database Schema
-- ============================================================
-- Run this in your Supabase SQL editor to set up the database.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS TABLE (extends Supabase auth.users)
-- ============================================================
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'founder', 'team', 'enterprise')),
  organization_id UUID,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ORGANIZATIONS TABLE
-- ============================================================
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES public.users(id),
  tier TEXT NOT NULL DEFAULT 'team',
  max_seats INT NOT NULL DEFAULT 5,
  stripe_customer_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add foreign key for users.organization_id
ALTER TABLE public.users
  ADD CONSTRAINT fk_users_organization
  FOREIGN KEY (organization_id) REFERENCES public.organizations(id);

-- ============================================================
-- COGNITIVE PROFILES TABLE
-- ============================================================
CREATE TABLE public.cognitive_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  version TEXT NOT NULL DEFAULT '1.0',
  profile_data JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_exportable BOOLEAN NOT NULL DEFAULT false,
  is_shareable BOOLEAN NOT NULL DEFAULT false,
  completion_percentage INT NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'assessment' CHECK (source IN ('assessment', 'imported', 'api')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_user ON public.cognitive_profiles(user_id);
CREATE INDEX idx_profiles_active ON public.cognitive_profiles(user_id, is_active);

-- ============================================================
-- CHAT SESSIONS TABLE
-- ============================================================
CREATE TABLE public.chat_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Conversation',
  agent_id TEXT NOT NULL,
  profile_id UUID REFERENCES public.cognitive_profiles(id),
  total_tokens INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chats_user ON public.chat_sessions(user_id);
CREATE INDEX idx_chats_updated ON public.chat_sessions(user_id, updated_at DESC);

-- ============================================================
-- CHAT MESSAGES TABLE
-- ============================================================
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  agent_id TEXT,
  model_used TEXT,
  tokens_input INT DEFAULT 0,
  tokens_output INT DEFAULT 0,
  tokens_total INT DEFAULT 0,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_chat ON public.chat_messages(chat_id);
CREATE INDEX idx_messages_chat_created ON public.chat_messages(chat_id, created_at);

-- ============================================================
-- USAGE RECORDS TABLE
-- ============================================================
CREATE TABLE public.usage_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  chat_id UUID REFERENCES public.chat_sessions(id),
  model_used TEXT NOT NULL,
  tokens_input INT NOT NULL DEFAULT 0,
  tokens_output INT NOT NULL DEFAULT 0,
  tokens_total INT NOT NULL DEFAULT 0,
  estimated_cost_cents NUMERIC(10, 4) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_usage_user ON public.usage_records(user_id);
CREATE INDEX idx_usage_user_month ON public.usage_records(user_id, created_at);
CREATE INDEX idx_usage_agent ON public.usage_records(agent_id);

-- ============================================================
-- USAGE SUMMARIES TABLE (materialized monthly)
-- ============================================================
CREATE TABLE public.usage_summaries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  period TEXT NOT NULL, -- YYYY-MM
  total_tokens BIGINT NOT NULL DEFAULT 0,
  total_cost_cents NUMERIC(10, 4) NOT NULL DEFAULT 0,
  conversation_count INT NOT NULL DEFAULT 0,
  by_agent JSONB DEFAULT '{}',
  by_model JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, period)
);

CREATE INDEX idx_summaries_user_period ON public.usage_summaries(user_id, period);

-- ============================================================
-- ANALYTICS EVENTS TABLE
-- ============================================================
CREATE TABLE public.analytics_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  properties JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_analytics_user ON public.analytics_events(user_id);
CREATE INDEX idx_analytics_type ON public.analytics_events(event_type);
CREATE INDEX idx_analytics_created ON public.analytics_events(created_at);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cognitive_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Users can read/update their own data
CREATE POLICY users_select ON public.users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY users_update ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Profiles: users see their own
CREATE POLICY profiles_select ON public.cognitive_profiles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY profiles_insert ON public.cognitive_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY profiles_update ON public.cognitive_profiles
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY profiles_delete ON public.cognitive_profiles
  FOR DELETE USING (auth.uid() = user_id);

-- Chat sessions: users see their own
CREATE POLICY chats_select ON public.chat_sessions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY chats_insert ON public.chat_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY chats_update ON public.chat_sessions
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY chats_delete ON public.chat_sessions
  FOR DELETE USING (auth.uid() = user_id);

-- Messages: users see messages in their chats
CREATE POLICY messages_select ON public.chat_messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.chat_sessions WHERE id = chat_id AND user_id = auth.uid())
  );
CREATE POLICY messages_insert ON public.chat_messages
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.chat_sessions WHERE id = chat_id AND user_id = auth.uid())
  );

-- Usage: users see their own
CREATE POLICY usage_select ON public.usage_records
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY usage_insert ON public.usage_records
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Summaries: users see their own
CREATE POLICY summaries_select ON public.usage_summaries
  FOR SELECT USING (auth.uid() = user_id);

-- Analytics: users see their own
CREATE POLICY analytics_select ON public.analytics_events
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY analytics_insert ON public.analytics_events
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Auto-create user profile row on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.cognitive_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_chats_updated_at
  BEFORE UPDATE ON public.chat_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================================
-- MONTHLY USAGE AGGREGATION FUNCTION
-- ============================================================
CREATE OR REPLACE FUNCTION public.aggregate_monthly_usage(
  p_user_id UUID,
  p_period TEXT -- YYYY-MM format
)
RETURNS void AS $$
DECLARE
  v_start DATE;
  v_end DATE;
BEGIN
  v_start := (p_period || '-01')::DATE;
  v_end := (v_start + INTERVAL '1 month')::DATE;

  INSERT INTO public.usage_summaries (user_id, period, total_tokens, total_cost_cents, conversation_count, by_agent, by_model)
  SELECT
    p_user_id,
    p_period,
    COALESCE(SUM(tokens_total), 0),
    COALESCE(SUM(estimated_cost_cents), 0),
    COUNT(DISTINCT chat_id),
    COALESCE(
      jsonb_object_agg(agent_id, agent_tokens) FILTER (WHERE agent_id IS NOT NULL),
      '{}'::jsonb
    ),
    COALESCE(
      jsonb_object_agg(model_used, model_tokens) FILTER (WHERE model_used IS NOT NULL),
      '{}'::jsonb
    )
  FROM (
    SELECT
      agent_id,
      model_used,
      chat_id,
      tokens_total,
      estimated_cost_cents,
      SUM(tokens_total) OVER (PARTITION BY agent_id) as agent_tokens,
      SUM(tokens_total) OVER (PARTITION BY model_used) as model_tokens
    FROM public.usage_records
    WHERE user_id = p_user_id
      AND created_at >= v_start
      AND created_at < v_end
  ) sub
  ON CONFLICT (user_id, period)
  DO UPDATE SET
    total_tokens = EXCLUDED.total_tokens,
    total_cost_cents = EXCLUDED.total_cost_cents,
    conversation_count = EXCLUDED.conversation_count,
    by_agent = EXCLUDED.by_agent,
    by_model = EXCLUDED.by_model,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
