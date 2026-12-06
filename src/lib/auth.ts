import { supabase } from './supabase'
import { ssoHashLogin } from './sso'
import { lerSessao } from './session'

export type Acesso = {
  empresaId: string
  nome: string
  isGerente: boolean
  origem: 'auth' | 'token'
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Dono/gerente: sessão Supabase recebida por hash da P7Store.
 * Funcionário: token por app validado em /access/:token.
 * Nunca abre tela de login — se não houver acesso, o chamador mostra aviso inline.
 */
export async function resolverAcesso(): Promise<Acesso | null> {
  await ssoHashLogin()

  const { data } = await supabase.auth.getSession()
  if (data.session) {
    const { data: empresaId, error } = await supabase.rpc('p7vision_admin_empresa')
    if (!error && typeof empresaId === 'string' && UUID.test(empresaId)) {
      return {
        empresaId,
        nome: data.session.user.email || 'Gestor',
        isGerente: true,
        origem: 'auth',
      }
    }
    return null
  }

  const s = lerSessao()
  if (!s) return null
  return {
    empresaId: s.empresaId,
    nome: s.nome || 'Colaborador',
    isGerente: s.isGerente,
    origem: 'token',
  }
}
