import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (typeof window !== 'undefined') {
  if (url && anonKey) {
    console.log('[Fridge Door] Supabase configured — board gate and persistence enabled')
  } else {
    console.warn(
      '[Fridge Door] Supabase not configured. Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
        'Ensure .env exists in the project root (copy from .env.example) and restart the dev server.'
    )
  }
}

/** Supabase client; null when .env is not configured (app can still run with mock data). */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null
