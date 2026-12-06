import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { lerSessao } from './session'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (.env.example)')
}

// Funcionário autenticado por token: header lido por get_empresa_id_from_email() no RLS.
let empresaToken: string | null = lerSessao()?.token || null

const customFetch: typeof fetch = (input, init) => {
  const headers = new Headers(init?.headers || {})
  if (empresaToken) headers.set('x-empresa-token', empresaToken)
  return fetch(input, { ...init, headers })
}

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: customFetch as any },
})

export function setEmpresaToken(token: string | null): void {
  empresaToken = token ?? null
}
