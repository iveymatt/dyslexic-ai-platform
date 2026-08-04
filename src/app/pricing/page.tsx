'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TIER_CONFIGS } from '@/lib/schemas/tiers';
import type { SubscriptionTier } from '@/types';

function PricingContent() {
  const [annual, setAnnual] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const success = searchParams.get('success');
  const canceled = searchParams.get('canceled');

  const tiers: SubscriptionTier[] = ['free', 'pro', 'founder', 'team'];

  async function handleSubscribe(tierId: SubscriptionTier) {
    if (tierId === 'free') {
      router.push('/');
      return;
    }
    if (tierId === 'team') {
      // Team tier — open contact form or mailto
      window.location.href = 'mailto:hello@dyslexic.ai?subject=Team Plan Inquiry';
      return;
    }

    setLoading(tierId);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: tierId, annual }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Checkout failed');
      }

      // Redirect to Stripe Checkout
      window.location.href = data.url;
    } catch (err) {
      console.error('Checkout error:', err);
      alert(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(null);
    }
  }

  async function handleManageSubscription() {
    setLoading('manage');
    try {
      const res = await fetch('/api/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to open portal');
      }

      window.location.href = data.url;
    } catch (err) {
      console.error('Portal error:', err);
      alert(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Status banners */}
        {success && (
          <div className="mb-8 p-4 rounded-xl bg-[#19ef22]/10 border border-[#19ef22]/30 text-center">
            <p className="text-[#19ef22] font-medium">Welcome to your new plan! Your subscription is now active.</p>
          </div>
        )}
        {canceled && (
          <div className="mb-8 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-center">
            <p className="text-yellow-400 font-medium">Checkout was canceled. No charges were made.</p>
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-12">
          <a href="/" className="text-sm text-gray-500 hover:text-gray-300 mb-4 inline-block">
            ← Back to app
          </a>
          <h1 className="text-4xl font-bold gradient-text mb-3">
            Built for brains that work differently
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Choose the plan that matches your thinking pace. All plans include
            voice input, text-to-speech, and dyslexia-friendly design.
          </p>

          {/* Billing toggle */}
          <div className="flex items-center justify-center gap-3 mt-8">
            <span className={`text-sm ${!annual ? 'text-white' : 'text-gray-500'}`}>Monthly</span>
            <button
              onClick={() => setAnnual(!annual)}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                annual ? 'bg-[#ff66cc]' : 'bg-[#2a2a4a]'
              }`}
              aria-label="Toggle annual billing"
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  annual ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-sm ${annual ? 'text-white' : 'text-gray-500'}`}>
              Annual <span className="text-[#19ef22] text-xs">(save 17%)</span>
            </span>
          </div>
        </div>

        {/* Pricing cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {tiers.map((tierId) => {
            const tier = TIER_CONFIGS[tierId];
            const price = annual
              ? Math.round(tier.annualPrice / 12)
              : tier.monthlyPrice;
            const isPopular = tierId === 'pro';
            const isLoading = loading === tierId;

            return (
              <div
                key={tierId}
                className={`relative rounded-2xl border p-6 flex flex-col ${
                  isPopular
                    ? 'border-[#ff66cc] bg-[#1a1a2e] shadow-lg shadow-[#ff66cc]/10'
                    : 'border-[#2a2a4a] bg-[#0f0f1e]'
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-xs font-medium gradient-primary text-white">
                    Most Popular
                  </span>
                )}

                <h3 className="text-lg font-semibold text-white mb-1">{tier.name}</h3>

                <div className="mb-4">
                  {price === 0 ? (
                    <span className="text-3xl font-bold text-white">Free</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold text-white">
                        ${(price / 100).toFixed(0)}
                      </span>
                      <span className="text-gray-400 text-sm">
                        /{tierId === 'team' ? 'seat/mo' : 'mo'}
                      </span>
                    </>
                  )}
                </div>

                <div className="text-sm text-gray-400 mb-4">
                  {tier.tokenLimit === -1
                    ? 'Unlimited tokens'
                    : `${(tier.tokenLimit / 1000).toFixed(0)}K tokens/mo`}
                </div>

                <ul className="space-y-2 mb-6 flex-1">
                  {tier.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                      <span className="text-[#19ef22] mt-0.5 flex-shrink-0">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSubscribe(tierId)}
                  disabled={isLoading}
                  className={`w-full py-2.5 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                    isPopular
                      ? 'gradient-primary text-white hover:opacity-90'
                      : tierId === 'free'
                        ? 'bg-[#1a1a2e] text-gray-300 border border-[#2a2a4a] hover:border-[#ff66cc]'
                        : 'bg-[#252540] text-white hover:bg-[#2a2a5a]'
                  }`}
                >
                  {isLoading
                    ? 'Redirecting...'
                    : tierId === 'free'
                      ? 'Get Started'
                      : tierId === 'team'
                        ? 'Contact Sales'
                        : 'Subscribe'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Manage subscription */}
        <div className="mt-8 text-center">
          <button
            onClick={handleManageSubscription}
            disabled={loading === 'manage'}
            className="text-sm text-gray-500 hover:text-gray-300 underline underline-offset-4 disabled:opacity-50"
          >
            {loading === 'manage' ? 'Opening...' : 'Manage existing subscription'}
          </button>
        </div>

        {/* Enterprise CTA */}
        <div className="mt-12 text-center p-8 rounded-2xl border border-[#2a2a4a] bg-[#0f0f1e]">
          <h3 className="text-xl font-semibold text-white mb-2">
            Enterprise & School Districts
          </h3>
          <p className="text-gray-400 mb-4 max-w-lg mx-auto">
            Custom agents, white-label deployment, API access, SSO, and dedicated support.
            Built for organizations supporting neurodivergent teams and students.
          </p>
          <a
            href="mailto:hello@dyslexic.ai?subject=Enterprise Inquiry"
            className="inline-block px-6 py-2.5 rounded-lg gradient-primary text-white font-medium hover:opacity-90 transition-opacity"
          >
            Talk to Us
          </a>
        </div>

        {/* FAQ */}
        <div className="mt-16 max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-white text-center mb-8">
            Common Questions
          </h2>
          <div className="space-y-4">
            {[
              {
                q: 'What counts as a token?',
                a: 'Tokens are how AI models measure text. Roughly, 1 token = 0.75 words. A typical conversation uses about 1,500 tokens. Your Free plan gives you ~30 conversations per month.',
              },
              {
                q: 'Can I switch plans anytime?',
                a: 'Yes. Upgrade instantly, downgrade at the end of your billing cycle. No contracts, no lock-in.',
              },
              {
                q: 'Is my data private?',
                a: 'Your cognitive profile and conversations are encrypted and never shared. We do not train AI models on your data.',
              },
              {
                q: 'What makes this different from ChatGPT?',
                a: 'Dyslexic AI adapts to YOUR brain. Your cognitive profile shapes every response — the structure, language complexity, detail level, and even the thinking approach. It is not a generic chatbot.',
              },
            ].map((faq, i) => (
              <details
                key={i}
                className="group rounded-xl border border-[#2a2a4a] bg-[#0f0f1e] overflow-hidden"
              >
                <summary className="px-5 py-4 cursor-pointer text-white font-medium list-none flex justify-between items-center hover:bg-[#1a1a2e] transition-colors">
                  {faq.q}
                  <span className="text-gray-500 group-open:rotate-45 transition-transform text-lg">+</span>
                </summary>
                <p className="px-5 pb-4 text-gray-400 text-sm leading-relaxed">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
      <PricingContent />
    </Suspense>
  );
}
