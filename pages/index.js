import { Auth } from '@supabase/auth-ui-react'
import { ThemeSupa } from '@supabase/auth-ui-shared'
import supabase from '../lib/supabase/client'
import { useAuth } from './_app'
import Link from 'next/link'

const Home = () => {
  const { session, user } = useAuth()

  if (!session) {
    return (
      <div className="container">
        <h1>Admin Back-Office</h1>
        <p>Please sign in to manage your establishment.</p>
        <Auth
          supabaseClient={supabase}
          appearance={{ theme: ThemeSupa }}
          providers={['google', 'github']} // Example providers
          socialLayout="horizontal"
        />
      </div>
    )
  }

  return (
    <div className="container">
      <h1>Welcome Back!</h1>
      <p>You are signed in as {user.email}.</p>
      <Link href="/dashboard/products">
        <button style={{ width: '100%', padding: '10px', marginTop: '20px' }}>
          Go to Dashboard
        </button>
      </Link>
      <button
        onClick={() => supabase.auth.signOut()}
        style={{ width: '100%', padding: '10px', marginTop: '10px', backgroundColor: '#f44336', color: 'white', border: 'none' }}
      >
        Sign Out
      </button>
    </div>
  )
}

export default Home
