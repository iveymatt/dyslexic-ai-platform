// ============================================================
// Stripe Webhook Handler
// ============================================================

import { NextRequest } from 'next/server';
import Stripe from 'stripe';
import { getStripe, priceTierMap } from '@/lib/stripe/config';
import { createAdminSupabase } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');

  if (!signature) {
    return Response.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return Response.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const admin = createAdminSupabase();

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const tier = session.metadata?.tier;

        if (userId && tier) {
          const { error } = await admin
            .from('users')
            .update({
              tier,
              stripe_customer_id: session.customer as string,
              stripe_subscription_id: session.subscription as string,
              updated_at: new Date().toISOString(),
            })
            .eq('id', userId);

          if (error) {
            console.error('[Stripe] Failed to update user after checkout:', error);
          } else {
            console.log(`[Stripe] Checkout completed: user=${userId}, tier=${tier}`);
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;
        const priceId = subscription.items.data[0]?.price.id;
        const tierMap = priceTierMap();
        const newTier = priceId ? tierMap[priceId] : undefined;

        if (userId && newTier) {
          const { error } = await admin
            .from('users')
            .update({
              tier: newTier,
              updated_at: new Date().toISOString(),
            })
            .eq('id', userId);

          if (error) {
            console.error('[Stripe] Failed to update subscription tier:', error);
          } else {
            console.log(`[Stripe] Subscription updated: user=${userId}, tier=${newTier}`);
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          const { error } = await admin
            .from('users')
            .update({
              tier: 'free',
              stripe_subscription_id: null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', userId);

          if (error) {
            console.error('[Stripe] Failed to downgrade user:', error);
          } else {
            console.log(`[Stripe] Subscription cancelled: user=${userId} → free`);
          }
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        // Find user by Stripe customer ID and flag the failed payment
        const { data: user } = await admin
          .from('users')
          .select('id, email')
          .eq('stripe_customer_id', customerId)
          .single();

        if (user) {
          console.log(`[Stripe] Payment failed: user=${user.id}, email=${user.email}`);
          // Optionally insert a notification record
          await admin
            .from('notifications')
            .insert({
              user_id: user.id,
              type: 'payment_failed',
              title: 'Payment Failed',
              message: 'Your subscription payment failed. Please update your payment method to keep your plan active.',
              read: false,
            })
            .then(({ error }) => {
              if (error) console.error('[Stripe] Failed to create notification:', error);
            });
        }
        break;
      }

      default:
        console.log(`[Stripe] Unhandled event type: ${event.type}`);
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return Response.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
