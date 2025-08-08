import { useState, useEffect } from 'react'
import { createServerClient } from '../../../../lib/supabase/server'
import supabase from '../../../../lib/supabase/client'
import Link from 'next/link'
import ClientLayout from '../../../../components/ClientLayout'

const OrderStatusPage = ({ initialOrder, error }) => {
  const [order, setOrder] = useState(initialOrder);

  useEffect(() => {
    if (!order) return;

    // Listen to changes on the specific order row
    const channel = supabase
      .channel(`realtime-order-${order.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${order.id}`
        },
        (payload) => {
          console.log('Order updated!', payload.new);
          setOrder(payload.new);
        }
      )
      .subscribe();

    // Cleanup the subscription on component unmount
    return () => {
      supabase.removeChannel(channel);
    };
  }, [order?.id]);

  if (error) {
    return (
      <div className="container" style={{ textAlign: 'center' }}>
        <h2>Error</h2>
        <p>{error}</p>
        <Link href={`/m/${initialOrder.establishment_id}`}>
            <button style={{ marginTop: '2rem' }}>Back to Menu</button>
        </Link>
      </div>
    )
  }

  return (
    <div className="container" style={{ textAlign: 'center' }}>
        <h1>Thank you for your order!</h1>
        <p>Order ID: #{order.id}</p>
        <h2>Order Status: <span style={{ color: order.status === 'paid' ? 'green' : 'orange' }}>{order.status.replace('_', ' ')}</span></h2>

        <div style={{ marginTop: '2rem', border: '1px solid #eee', padding: '1rem' }}>
            <h3>Timeline</h3>
            <p>✅ Order Received</p>
            <p>{order.status === 'in_preparation' || order.status === 'ready' || order.status === 'served' || order.status === 'paid' ? '✅ In Preparation' : '⏳ In Preparation'}</p>
            <p>{order.status === 'ready' || order.status === 'served' || order.status === 'paid' ? '✅ Ready for Pickup' : '⏳ Ready for Pickup'}</p>
            <p>{order.status === 'served' ? '✅ Served' : '⏳ Served'}</p>
        </div>

        {order.status !== 'paid' && <p style={{ marginTop: '1rem', fontStyle: 'italic' }}>Waiting for payment confirmation...</p>}

        <Link href={`/m/${order.establishment_id}`}>
            <button style={{ marginTop: '2rem' }}>Place Another Order</button>
        </Link>
    </div>
  )
}

const OrderStatusPageWithLayout = (props) => (
    <ClientLayout>
        <OrderStatusPage {...props} />
    </ClientLayout>
)

export const getServerSideProps = async (ctx) => {
  const { establishmentId, orderId } = ctx.params
  const supabase = createServerClient(ctx)

  const { data: order, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .eq('establishment_id', establishmentId)
    .single()

  if (error || !order) {
    return {
      props: {
        error: 'Order not found.',
        initialOrder: { establishment_id: establishmentId } // Provide establishmentId for the back button
      }
    }
  }

  return {
    props: {
      initialOrder: order,
    },
  }
}

export default OrderStatusPageWithLayout;
