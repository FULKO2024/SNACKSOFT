import { createServerClient } from '../../lib/supabase/server'
import Link from 'next/link'

// This page is protected by server-side rendering
const ProductsDashboard = ({ user }) => {
  return (
    <div className="container">
      <h2>Products Dashboard</h2>
      <p>Welcome, {user.email}!</p>
      <p>This is a protected page. You can only see it if you are logged in.</p>
      <p>Here you will manage your products and categories.</p>
      <Link href="/">
        <button style={{ marginTop: '20px' }}>Back to Home</button>
      </Link>
    </div>
  )
}

export const getServerSideProps = async (ctx) => {
  const supabase = createServerClient(ctx)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    // If no user, redirect to the login page
    return {
      redirect: {
        destination: '/',
        permanent: false,
      },
    }
  }

  // If there is a user, return it as a prop
  return {
    props: {
      user,
    },
  }
}

export default ProductsDashboard
