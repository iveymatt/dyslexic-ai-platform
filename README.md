# Dyslexic AI

**Voice-first cognitive partner for dyslexic and neurodivergent thinkers.**

A platform that adapts to how your brain works — reducing cognitive load, structuring messy thoughts, and making every AI interaction accessible.

## Architecture

```
src/
├── app/                          # Next.js 14 App Router
│   ├── api/
│   │   ├── chat/                 # Chat endpoint (LLM orchestration)
│   │   ├── agents/               # Agent definitions API
│   │   ├── profiles/             # Cognitive profile CRUD
│   │   ├── usage/                # Usage tracking API
│   │   └── webhooks/stripe/      # Stripe webhook handler
│   ├── assessment/               # 7-step cognitive profile builder
│   ├── dashboard/                # Usage analytics dashboard
│   └── pricing/                  # Subscription tiers page
├── components/
│   ├── chat/                     # ChatInterface, MessageBubble, VoiceInput
│   └── layout/                   # Sidebar
├── lib/
│   ├── agents/                   # Agent definitions + orchestrator
│   ├── providers/                # LLM provider abstraction (OpenAI, etc.)
│   ├── schemas/                  # CognitiveProfile, tiers
│   ├── stripe/                   # Billing scaffold
│   ├── supabase/                 # Auth client + server
│   └── usage/                    # Token metering
├── stores/                       # Zustand global state
├── types/                        # TypeScript type system
└── supabase/migrations/          # Database schema
```

## Quick Start

```bash
# Install
npm install

# Copy env file and fill in your keys
cp .env.local.example .env.local

# Run dev server
npm run dev
```

Works immediately in demo mode (no API keys needed — uses mock responses).

## Core Systems

**Cognitive Profile Engine** — Structured JSON schema capturing how a user processes information, thinks, communicates, and what accessibility features they need. This profile is injected into every agent interaction to personalize responses.

**Agent Orchestration** — Pluggable agent framework with profile-based adaptation rules. Each agent has a system prompt, model preference, and rules that modify behavior based on the user's cognitive profile.

**LLM Provider Abstraction** — Swap between OpenAI, Anthropic, Google without touching agent or UI code. Cost tracking per model built in.

**Usage Metering** — Token tracking per user, per agent, per model. Enforces tier limits and triggers upgrade prompts.

**Stripe Billing** — Checkout sessions, customer portal, webhook handlers for subscription lifecycle events.

## Subscription Tiers

| Tier | Price | Tokens/mo | Agents |
|------|-------|-----------|--------|
| Free | $0 | 50K | 3 basic |
| Pro | $19/mo | 500K | All standard |
| Founder | $39/mo | 1.5M | All + priority |
| Team | $29/seat/mo | 1M/seat | All + admin |

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **State:** Zustand
- **Auth:** Supabase
- **Database:** Supabase (PostgreSQL)
- **LLM:** OpenAI (swappable)
- **Billing:** Stripe
- **Deployment:** Vercel
