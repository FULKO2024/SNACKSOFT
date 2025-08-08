import { createServerClient } from '../../../lib/supabase/server'
import Link from 'next/link'
import ClientLayout from '../../../components/ClientLayout'
import { useCart } from '../../../lib/cartContext'

// This is the client-facing menu page.
const MenuPage = ({ establishment, categories, error }) => {
  const { cart, addToCart } = useCart();

  if (error) {
    return (
      <div className="container">
        <h2>Error</h2>
        <p>{error}</p>
      </div>
    )
  }

  const cartItemCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <div>
      <header style={{ padding: '1rem', textAlign: 'center', background: '#333', color: 'white' }}>
        <h1>Welcome to {establishment.name}</h1>
      </header>
      <main style={{ padding: '1rem', paddingBottom: '80px' /* space for cart button */ }}>
        {categories.map(category => (
          <div key={category.id}>
            <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>{category.name}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
              {category.products.length > 0 ? (
                category.products.map(product => (
                  <div key={product.id} style={{ border: '1px solid #ddd', padding: '1rem', borderRadius: '8px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>
                      <p><strong>Price:</strong> ${product.price}</p>
                    </div>
                    <button onClick={() => addToCart(product)} style={{ marginTop: '1rem', padding: '0.5rem', cursor: 'pointer' }}>
                      Add to Cart
                    </button>
                  </div>
                ))
              ) : (
                <p>No products in this category yet.</p>
              )}
            </div>
          </div>
        ))}
        <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 100 }}>
            <Link href={`/m/${establishment.id}/cart`}>
                <button style={{ padding: '1rem 2rem', fontSize: '1.2rem', borderRadius: '50px', cursor: 'pointer' }}>
                    View Cart ({cartItemCount})
                </button>
            </Link>
        </div>
      </main>
    </div>
  )
}

// We need to wrap the page with the layout
const MenuPageWithLayout = (props) => (
  <ClientLayout>
    <MenuPage {...props} />
  </ClientLayout>
);

export const getServerSideProps = async (ctx) => {
  const { establishmentId } = ctx.params
  const supabase = createServerClient(ctx)

  // Fetch establishment details
  const { data: establishment, error: establishmentError } = await supabase
    .from('establishments')
    .select('id, name')
    .eq('id', establishmentId)
    .single()

  if (establishmentError || !establishment) {
    return { props: { error: 'This establishment could not be found.' } }
  }

  // Fetch categories and their products for the given establishment
  const { data: categories, error: categoriesError } = await supabase
    .from('categories')
    .select(`
      id,
      name,
      products (
        id,
        name,
        description,
        price,
        is_available
      )
    `)
    .eq('establishment_id', establishmentId)
    .eq('products.is_available', true) // Only fetch available products
    .order('name', { ascending: true })

  if (categoriesError) {
    return { props: { error: 'Could not fetch the menu. Please try again later.' } }
  }

  return {
    props: {
      establishment,
      categories,
    },
  }
}

export default MenuPageWithLayout;
