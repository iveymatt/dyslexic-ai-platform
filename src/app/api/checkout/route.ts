// ============================================================
// Stripe Checkout API Route
// ============================================================
// Creates a Stripe Checkout session for subscription upgrades.

import { NextRequest } from 'next/server';
import { createCheckoutSession } from '@/lib/stripe/config';
import { createServerSupabase } from '@/lib/supabase/server';
import type { SubscriptionTier } from '@/types';

const VALID_TIERS: SubscriptionTier[] = ['pro', 'founder', 'team'];

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { tier, annual } = body as { tier: SubscriptionTier; annual: boolean };

    if (!VALID_TIERS.includes(tier)) {
      return Response.json({ error: 'Invalid tier' }, { status: 400 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const url = await createCheckoutSession({
      userId: user.id,
      email: user.email!,
      tier,
      annual: !!annual,
      successUrl: `${appUrl}/pricing?success=true`,
      cancelUrl: `${appUrl}/pricing?canceled=true`,
    });

    return Response.json({ url });
  } catch (error) {
    console.error('Checkout error:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Checkout failed' },
      { status: 500 },
    );
  }
}
