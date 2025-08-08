import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

console.log(`Function "payment-webhook" up and running!`);

// This webhook is called by the payment provider after a successful payment.
// It updates the order status in the database.

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // In a real app, you'd verify the signature from the payment provider.
    // const signature = req.headers.get('Stripe-Signature');
    // const body = await req.text();
    // stripe.webhooks.constructEvent(body, signature, Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET'));

    const { type, data } = await req.json()

    // For this simulation, we'll expect a simple payload.
    // e.g., { type: "payment.success", data: { orderId: "123" } }
    if (type === 'payment.success' && data.orderId) {
      const orderId = data.orderId;

      // Create an admin client to bypass RLS.
      const supabaseAdmin = createClient(
        Deno.env.get('NEXT_PUBLIC_SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      // Update the order status to 'paid'.
      const { data: updatedOrder, error } = await supabaseAdmin
        .from('orders')
        .update({ status: 'paid' })
        .eq('id', orderId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update order: ${error.message}`);
      }

      console.log(`Order ${orderId} successfully marked as paid.`);

      // TODO: Implement stock deduction.
      // This should be done in a transaction to ensure atomicity.
      // 1. Get all order_items for the orderId.
      // 2. For each item, decrement the stock_quantity in the products table.
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
})
