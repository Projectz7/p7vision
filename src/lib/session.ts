export type SessaoToken = {
  id: string
  nome: string
  isGerente: boolean
  empresaId: string
  token: string
}

const KEY = 'p7vision_session'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Só grava sessões com empresa válida — nada de objeto cru vindo de outro app. */
export function salvarSessao(s: SessaoToken): void {
  if (!UUID.test(s.empresaId) || !s.token) return
  const limpo: SessaoToken = {
    id: String(s.id || ''),
    nome: String(s.nome || '').slice(0, 120),
    isGerente: s.isGerente === true,
    empresaId: s.empresaId,
    token: s.token,
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(limpo))
  } catch {
    // localStorage indisponível — segue sem sessão persistida
  }
}

/** Normaliza/sanitiza qualquer dado de cache antes de usar no render. */
export function lerSessao(): SessaoToken | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const o: any = JSON.parse(raw)
    if (!o || typeof o !== 'object') return null
    const empresaId = typeof o.empresaId === 'string' ? o.empresaId : typeof o.empresa_id === 'string' ? o.empresa_id : ''
    if (!UUID.test(empresaId)) return null
    const token = typeof o.token === 'string' ? o.token : ''
    if (!token) return null
    return {
      id: typeof o.id === 'string' ? o.id : '',
      nome: typeof o.nome === 'string' ? o.nome.slice(0, 120) : '',
      isGerente: o.isGerente === true || o.is_gerente === true,
      empresaId,
      token,
    }
  } catch {
    return null
  }
}

export function limparSessao(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}
