// ============================================================
// Stripe Customer Portal API Route
// ============================================================
// Creates a billing portal session so users can manage their subscription.

import { createPortalSession } from '@/lib/stripe/config';
import { createServerSupabase } from '@/lib/supabase/server';
import { createAdminSupabase } from '@/lib/supabase/admin';

export async function POST() {
  try {
    const supabase = await createServerSupabase();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Look up the user's Stripe customer ID from the database
    const admin = createAdminSupabase();
    const { data: profile } = await admin
      .from('users')
      .select('stripe_customer_id')
      .eq('id', user.id)
      .single() as { data: { stripe_customer_id: string | null } | null };

    if (!profile?.stripe_customer_id) {
      return Response.json(
        { error: 'No active subscription found' },
        { status: 400 },
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const url = await createPortalSession({
      stripeCustomerId: profile.stripe_customer_id,
      returnUrl: `${appUrl}/pricing`,
    });

    return Response.json({ url });
  } catch (error) {
    console.error('Portal error:', error);
    return Response.json(
      { error: 'Failed to create portal session' },
      { status: 500 },
    );
  }
}
