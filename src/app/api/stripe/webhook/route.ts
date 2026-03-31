import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { stripe } from '@/lib/stripe';
import { createServiceClient } from '@/lib/supabase/server';
import type Stripe from 'stripe';

export const dynamic = 'force-dynamic';

// ---------------------------------------------------------------------------
// POST /api/stripe/webhook — Handle Stripe webhook events
// ---------------------------------------------------------------------------
export async function POST(request: Request) {
  try {
    const body = await request.text();
    const headerStore = await headers();
    const signature = headerStore.get('stripe-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing stripe-signature header' },
        { status: 400 },
      );
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error('STRIPE_WEBHOOK_SECRET is not set');
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 500 },
      );
    }

    // --- Verify webhook signature ---
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('Webhook signature verification failed:', message);
      return NextResponse.json(
        { error: `Webhook Error: ${message}` },
        { status: 400 },
      );
    }

    // Use service client for admin-level DB access (bypasses RLS)
    const supabase = await createServiceClient();

    // --- Handle events ---
    switch (event.type) {
      // ------------------------------------------------------------------
      // Checkout completed — activate subscription
      // ------------------------------------------------------------------
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.supabase_user_id;
        const plan = session.metadata?.plan as 'monthly' | 'yearly' | undefined;

        if (!userId) {
          console.error('checkout.session.completed: missing supabase_user_id in metadata');
          break;
        }

        const subscriptionId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription?.id;

        const { error: checkoutUpdateError } = await supabase
          .from('profiles')
          .update({
            subscription_status: 'active',
            subscription_plan: plan ?? 'monthly',
            stripe_customer_id:
              typeof session.customer === 'string'
                ? session.customer
                : session.customer?.id ?? null,
            stripe_subscription_id: subscriptionId ?? null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId);

        if (checkoutUpdateError) {
          console.error('Webhook DB update failed:', checkoutUpdateError);
          return NextResponse.json({ error: 'DB update failed' }, { status: 500 });
        }

        // Record charity contribution from this payment
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('selected_charity_id, charity_percentage')
          .eq('id', userId)
          .single();

        if (userProfile?.selected_charity_id) {
          const amountPaid = (session.amount_total ?? 999) / 100; // cents to pounds
          const charityAmount = amountPaid * (userProfile.charity_percentage / 100);

          await supabase.from('charity_contributions').insert({
            user_id: userId,
            charity_id: userProfile.selected_charity_id,
            amount: charityAmount,
            source: 'subscription',
          });

          // Update charity's total_raised
          await supabase
            .from('charities')
            .update({ total_raised: charityAmount })
            .eq('id', userProfile.selected_charity_id);
        }

        break;
      }

      // ------------------------------------------------------------------
      // Subscription updated — sync plan/status
      // ------------------------------------------------------------------
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.supabase_user_id;

        if (!userId) {
          console.error('customer.subscription.updated: missing supabase_user_id in metadata');
          break;
        }

        const status = mapStripeStatus(subscription.status);
        const plan = subscription.metadata?.plan as 'monthly' | 'yearly' | undefined;

        const updatePayload: Record<string, unknown> = {
          subscription_status: status,
          updated_at: new Date().toISOString(),
        };

        if (plan) {
          updatePayload.subscription_plan = plan;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const periodEnd = (subscription as any).current_period_end;
        if (periodEnd && typeof periodEnd === 'number') {
          updatePayload.subscription_end_date = new Date(
            periodEnd * 1000,
          ).toISOString();
        }

        await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('id', userId);

        break;
      }

      // ------------------------------------------------------------------
      // Subscription deleted — cancel
      // ------------------------------------------------------------------
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.supabase_user_id;

        if (!userId) {
          console.error('customer.subscription.deleted: missing supabase_user_id in metadata');
          break;
        }

        await supabase
          .from('profiles')
          .update({
            subscription_status: 'cancelled',
            stripe_subscription_id: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId);

        break;
      }

      default:
        // Unhandled event type — acknowledge silently
        break;
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[POST /api/stripe/webhook]', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// Map Stripe subscription status to our internal status enum
// ---------------------------------------------------------------------------
function mapStripeStatus(
  stripeStatus: Stripe.Subscription.Status,
): 'active' | 'inactive' | 'cancelled' | 'past_due' {
  switch (stripeStatus) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
      return 'past_due';
    case 'canceled':
    case 'unpaid':
      return 'cancelled';
    default:
      return 'inactive';
  }
}
