import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'

console.log(`Function "create-checkout-session" up and running!`);

// This function will be called by the client with the cart details.
// In a real-world scenario, this would interact with a payment provider like Stripe.
// For now, it will just return a mock success URL.

serve(async (req) => {
  // This is needed if you're planning to invoke your function from a browser.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { orderId, establishmentId } = await req.json()

    if (!orderId || !establishmentId) {
      throw new Error("Order ID and Establishment ID are required.");
    }

    // In a real application, you would create a Stripe Checkout session here:
    // const session = await stripe.checkout.sessions.create({ ... });
    // const checkoutUrl = session.url;

    // For this simulation, we'll just construct a success URL that
    // redirects the user to their order tracking page.
    const baseUrl = Deno.env.get('NEXT_PUBLIC_SITE_URL') || 'http://localhost:3000';
    const checkoutUrl = `${baseUrl}/m/${establishmentId}/order/${orderId}?payment_success=true`;

    return new Response(JSON.stringify({ checkoutUrl }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
