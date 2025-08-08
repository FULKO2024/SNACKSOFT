import { createPagesBrowserClient } from '@supabase/ssr'

// Note: It's recommended to create a singleton client instance.
// This is safe to use in the browser.
const supabase = createPagesBrowserClient({
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
})

export default supabase
