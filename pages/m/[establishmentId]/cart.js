import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import ClientLayout from '../../../components/ClientLayout'
import { useCart } from '../../../lib/cartContext'
import supabase from '../../../lib/supabase/client'

const CartPage = () => {
  const { cart, removeFromCart, updateQuantity, getCartTotal, clearCart } = useCart();
  const router = useRouter();
  const { establishmentId } = router.query;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handlePlaceOrder = async () => {
    setLoading(true);
    setError(null);

    try {
      // 1. Create the order in the database
      const total = getCartTotal();
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert({
          establishment_id: establishmentId,
          total_amount: total,
          status: 'awaiting_payment', // New status
        })
        .select()
        .single();

      if (orderError) throw orderError;

      const orderId = orderData.id;

      // 2. Create the order items
      const orderItems = cart.map(item => ({
        order_id: orderId,
        product_id: item.id,
        quantity: item.quantity,
        unit_price: item.price,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // 3. Invoke the edge function to get a checkout URL
      const { data: funcData, error: funcError } = await supabase.functions.invoke(
        'create-checkout-session',
        { body: { orderId, establishmentId } }
      );

      if (funcError) throw funcError;

      // 4. Redirect to the checkout URL
      const { checkoutUrl } = funcData;
      if (checkoutUrl) {
        // Clear the cart before redirecting
        clearCart();
        window.location.href = checkoutUrl;
      } else {
        throw new Error("Could not retrieve a valid checkout URL.");
      }

    } catch (err) {
      console.error(err);
      setError('There was an error placing your order. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div>
      <header style={{ padding: '1rem', textAlign: 'center', background: '#333', color: 'white' }}>
        <h1>My Cart</h1>
      </header>
      <main style={{ padding: '1rem' }}>
        {cart.length === 0 ? (
          <p>Your cart is empty.</p>
        ) : (
          <div>
            {cart.map(item => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #ddd', padding: '1rem 0' }}>
                <div>
                  <h3>{item.name}</h3>
                  <p>${item.price} x {item.quantity}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.id, parseInt(e.target.value, 10))}
                    style={{ width: '50px', marginRight: '1rem', textAlign: 'center' }}
                    disabled={loading}
                  />
                  <button onClick={() => removeFromCart(item.id)} style={{ background: 'red', color: 'white' }} disabled={loading}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <div style={{ marginTop: '2rem', textAlign: 'right' }}>
              <h2>Total: ${getCartTotal()}</h2>
            </div>
            {error && <p style={{ color: 'red', textAlign: 'center' }}>{error}</p>}
            <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                <button onClick={handlePlaceOrder} disabled={loading} style={{ padding: '1rem 2rem', fontSize: '1.2rem', cursor: 'pointer' }}>
                    {loading ? 'Processing...' : 'Passer la commande'}
                </button>
            </div>
          </div>
        )}
        <div style={{ marginTop: '2rem' }}>
          <Link href={`/m/${establishmentId}`}>
            <button disabled={loading}>&larr; Back to Menu</button>
          </Link>
        </div>
      </main>
    </div>
  );
};

const CartPageWithLayout = (props) => (
  <ClientLayout>
    <CartPage {...props} />
  </ClientLayout>
);

export default CartPageWithLayout;
