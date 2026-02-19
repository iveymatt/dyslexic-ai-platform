# Dyslexic AI — Platform Milestones

## Milestone 1: Core Platform Foundation [DONE]
- [x] Next.js 14 project setup with TypeScript
- [x] Cognitive Profile schema v1 (JSON-based)
- [x] Agent abstraction model
- [x] LLM provider abstraction layer (OpenAI implemented)
- [x] Subscription tier configuration
- [x] Usage tracking system (in-memory MVP)
- [x] Stripe integration scaffold
- [x] Supabase schema + RLS policies
- [x] Environment variable configuration

## Milestone 2: Chat Interface MVP
- [x] Voice input (Web Speech API)
- [x] Text-to-speech output
- [x] Message bubbles with TTS/copy actions
- [x] Agent selector
- [x] Chat history sidebar
- [x] Mock response fallback (no API key mode)
- [ ] Streaming responses (SSE)
- [ ] Markdown rendering in messages
- [ ] Export chat as text/PDF

## Milestone 3: Cognitive Profile Assessment
- [x] 7-step assessment flow
- [x] Identity, conditions, processing, thinking, communication, accessibility
- [x] Profile review and save
- [x] Profile-to-prompt-context engine
- [ ] Progressive profiling (update over time)
- [ ] Profile import/export (JSON)
- [ ] Profile comparison view

## Milestone 4: Authentication & User Management
- [ ] Supabase Auth integration (email/password + OAuth)
- [ ] User creation trigger (auto-create profile row)
- [ ] Protected routes middleware
- [ ] Session management
- [ ] Account settings page
- [ ] Password reset flow

## Milestone 5: Stripe Billing Integration
- [ ] Create Stripe products and prices
- [ ] Checkout session flow (subscribe)
- [ ] Customer portal (manage subscription)
- [ ] Webhook handlers (subscription lifecycle)
- [ ] Tier upgrade/downgrade logic
- [ ] Usage limit enforcement (hard/soft caps)
- [ ] Payment failure handling
- [ ] Invoice and receipt emails

## Milestone 6: Agent Orchestration v2
- [ ] Streaming agent responses (SSE)
- [ ] Agent hot-swapping mid-conversation
- [ ] Multi-agent workflows (chained agents)
- [ ] Agent memory (conversation context persistence)
- [ ] Custom agent creation UI
- [ ] Agent performance analytics

## Milestone 7: Database Migration
- [ ] Migrate from in-memory to Supabase
- [ ] Chat session persistence
- [ ] Message persistence with token tracking
- [ ] Usage record persistence
- [ ] Monthly usage aggregation (cron/function)
- [ ] Profile CRUD operations via Supabase

## Milestone 8: Dashboard & Analytics
- [x] Usage overview dashboard
- [x] Token consumption visualization
- [x] Agent usage breakdown
- [x] Plan details display
- [ ] Time-series usage charts
- [ ] Cost projection estimator
- [ ] Export usage reports (CSV)
- [ ] Admin dashboard (team tier)

## Milestone 9: Provider Expansion
- [ ] Anthropic Claude provider implementation
- [ ] Google Gemini provider implementation
- [ ] Provider fallback/failover logic
- [ ] Model routing by agent preference
- [ ] Cost optimization (auto-select cheapest adequate model)
- [ ] Provider health monitoring

## Milestone 10: B2B & Team Features
- [ ] Organization management
- [ ] Team member invitations
- [ ] Shared cognitive profiles
- [ ] Admin dashboard (usage per member)
- [ ] SSO integration (SAML/OIDC)
- [ ] Role-based access control

## Milestone 11: Platform Extensions
- [ ] Workflow templates marketplace
- [ ] Custom agent publishing
- [ ] API key management (B2A access)
- [ ] Webhook integrations
- [ ] Zapier/Make connectors
- [ ] White-label configuration

## Milestone 12: Education & Enterprise
- [ ] School district dashboard
- [ ] Student progress tracking
- [ ] IEP/504 accommodation integration
- [ ] Educator agent templates
- [ ] Classroom mode
- [ ] Compliance reporting (FERPA)
- [ ] Enterprise SSO + SCIM
- [ ] Custom SLA configuration


## Revenue Milestones

| Milestone | Users | MRR Target | Timeline |
|-----------|-------|------------|----------|
| MVP Launch | 50 free, 10 paid | $200 | Month 1-2 |
| Product-Market Fit | 200 free, 50 paid | $1,200 | Month 3-4 |
| Growth | 1,000 free, 200 paid | $5,000 | Month 5-8 |
| Scale | 5,000 free, 500 paid | $15,000 | Month 9-12 |
| B2B Entry | + 10 teams | $25,000 | Month 12-18 |
