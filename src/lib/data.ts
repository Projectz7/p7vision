import { supabase } from './supabase'

export type Empresa = { id: string; nome: string; subtitle: string; logoUrl: string | null }

export type Obra = {
  id: string
  titulo: string
  cliente: string
  clienteId: string
  endereco: string
  status: string
  dataInicio: string
  dataPrevisaoFim: string
  valor: number
  responsavel: string
  criadoEm: string
}

export type Pedido = {
  id: string
  numero: string
  obraId: string
  cliente: string
  status: string
  dataPedido: string
  dataPrevisaoEntrega: string
  dataEntregaReal: string
  valor: number
  criadoEm: string
}

export type Cliente = {
  id: string
  nome: string
  telefone: string
  email: string
  empresa: string
  endereco: string
  cidade: string
  estado: string
  cep: string
  criadoEm: string
}

export type Dados = {
  empresa: Empresa | null
  obras: Obra[]
  pedidos: Pedido[]
  clientes: Cliente[]
}

export type Alerta = {
  id: string
  tipo: 'atraso' | 'cobranca' | 'sem_previsao'
  titulo: string
  detalhe: string
}

const txt = (v: unknown): string => {
  if (typeof v === 'string') return v.trim()
  if (v == null) return ''
  return String(v).slice(0, 200)
}

const num = (v: unknown): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

const data = (v: unknown): string => (typeof v === 'string' ? v.slice(0, 10) : '')

function normEmpresa(r: any): Empresa | null {
  if (!r || typeof r !== 'object') return null
  return {
    id: txt(r.id),
    nome: txt(r.nome) || 'Minha empresa',
    subtitle: txt(r.subtitle),
    logoUrl: typeof r.logo_url === 'string' && r.logo_url.startsWith('http') ? r.logo_url : null,
  }
}

function normObra(r: any): Obra | null {
  if (!r || typeof r !== 'object' || !txt(r.id)) return null
  return {
    id: txt(r.id),
    titulo: txt(r.titulo) || 'Obra sem título',
    cliente: txt(r.cliente),
    clienteId: txt(r.cliente_id),
    endereco: txt(r.endereco),
    status: txt(r.status),
    dataInicio: data(r.data_inicio),
    dataPrevisaoFim: data(r.data_previsao_fim),
    valor: num(r.valor),
    responsavel: txt(r.responsavel),
    criadoEm: data(r.created_at),
  }
}

function normPedido(r: any): Pedido | null {
  if (!r || typeof r !== 'object' || !txt(r.id)) return null
  return {
    id: txt(r.id),
    numero: txt(r.numero),
    obraId: txt(r.obra_id),
    cliente: txt(r.cliente),
    status: txt(r.status),
    dataPedido: data(r.data_pedido),
    dataPrevisaoEntrega: data(r.data_previsao_entrega),
    dataEntregaReal: data(r.data_entrega_real),
    valor: num(r.valor),
    criadoEm: data(r.created_at),
  }
}

function normCliente(r: any): Cliente | null {
  if (!r || typeof r !== 'object' || !txt(r.id)) return null
  return {
    id: txt(r.id),
    nome: txt(r.nome) || 'Cliente sem nome',
    telefone: txt(r.telefone),
    email: txt(r.email),
    empresa: txt(r.empresa),
    endereco: txt(r.endereco),
    cidade: txt(r.cidade),
    estado: txt(r.estado),
    cep: txt(r.cep),
    criadoEm: data(r.created_at),
  }
}

const arr = <T>(v: unknown, fn: (r: any) => T | null): T[] =>
  Array.isArray(v) ? v.map(fn).filter((x): x is T => x !== null) : []

/** RPC única, security definer: funciona para dono/gerente (auth) e funcionário (token). */
export async function carregarDados(empresaId: string): Promise<Dados> {
  const { data: result, error } = await supabase.rpc('p7vision_carregar', {
    p_empresa: empresaId,
  })
  if (error) throw new Error(error.message)
  const raw: any = typeof result === 'string' ? JSON.parse(result) : result
  return {
    empresa: normEmpresa(raw?.empresa),
    obras: arr(raw?.obras, normObra),
    pedidos: arr(raw?.pedidos, normPedido),
    clientes: arr(raw?.clientes, normCliente),
  }
}

export const ETAPAS_OBRA: { key: string; label: string; cor: string }[] = [
  { key: '1-Orçando', label: 'Orçando', cor: '#94a3b8' },
  { key: '2-Projetando', label: 'Projetando', cor: '#6366f1' },
  { key: '3-Aprovado', label: 'Aprovado', cor: '#0ea5e9' },
  { key: '4-Comprando', label: 'Comprando', cor: '#14b8a6' },
  { key: '5-Fabricando', label: 'Fabricando', cor: '#f59e0b' },
  { key: '6-Instalando', label: 'Instalando', cor: '#f97316' },
  { key: '7-Concluído', label: 'Concluído', cor: '#22c55e' },
  { key: '8-Reparando', label: 'Reparando', cor: '#a855f7' },
  { key: '9-COBRANÇA', label: 'Cobrança', cor: '#ef4444' },
  { key: 'Cancelado', label: 'Cancelado', cor: '#64748b' },
]

const OBRA_FECHADA = ['7-Concluído', 'Cancelado']
const PEDIDO_FECHADO = ['Concluído', 'Instalado']

export type Indicadores = {
  totalClientes: number
  obrasAtivas: number
  obrasConcluidas: number
  negociacoes: number
  pedidosAbertos: number
  pedidosAtrasados: number
  valorEmCurso: number
  valorConcluido: number
  funil: { status: string; label: string; total: number; valor: number; cor: string }[]
  pedidosPorStatus: { status: string; total: number }[]
  alertas: Alerta[]
  localizacoes: {
    clienteId: string
    nome: string
    endereco: string
    cidade: string
    mapsUrl: string
    obras: { titulo: string; status: string; endereco: string }[]
  }[]
}

export function calcularIndicadores(d: Dados): Indicadores {
  const hoje = new Date().toISOString().slice(0, 10)

  const funil = ETAPAS_OBRA.map((e) => {
    const lista = d.obras.filter((o) => o.status === e.key)
    return { status: e.key, label: e.label, cor: e.cor, total: lista.length, valor: lista.reduce((s, o) => s + o.valor, 0) }
  })

  const statusPedidos = Array.from(new Set(d.pedidos.map((p) => p.status).filter(Boolean)))
    .sort()
    .map((status) => ({ status, total: d.pedidos.filter((p) => p.status === status).length }))

  const atrasados = d.pedidos.filter(
    (p) => p.dataPrevisaoEntrega && p.dataPrevisaoEntrega < hoje && !PEDIDO_FECHADO.includes(p.status)
  )

  const alertas: Alerta[] = [
    ...atrasados.map((p) => ({
      id: `atraso-${p.id}`,
      tipo: 'atraso' as const,
      titulo: `Pedido ${p.numero || '#' + p.id.slice(0, 6)} atrasado`,
      detalhe: `${p.cliente || 'Cliente não informado'} · prazo era ${p.dataPrevisaoEntrega}`,
    })),
    ...d.obras.filter((o) => o.status === '9-COBRANÇA').map((o) => ({
      id: `cobranca-${o.id}`,
      tipo: 'cobranca' as const,
      titulo: `Cobrança pendente: ${o.titulo}`,
      detalhe: `${o.cliente || 'Cliente não informado'} · ${o.valor ? 'R$ ' + o.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : 'sem valor'}`,
    })),
    ...d.obras.filter(
      (o) => !OBRA_FECHADA.includes(o.status) && !o.dataPrevisaoFim
    ).map((o) => ({
      id: `previsao-${o.id}`,
      tipo: 'sem_previsao' as const,
      titulo: `Sem previsão: ${o.titulo}`,
      detalhe: `${o.cliente || 'Cliente não informado'} · etapa ${o.status || 'não informada'}`,
    })),
  ]

  const localizacoes = d.clientes
    .map((c) => {
      const obras = d.obras.filter((o) => o.clienteId === c.id || (!!c.nome && o.cliente.toLowerCase() === c.nome.toLowerCase()))
      const endereco = c.endereco || obras.find((o) => !!o.endereco)?.endereco || ''
      const cidade = [c.cidade, c.estado].filter(Boolean).join(' - ')
      const query = [endereco, cidade, c.cep].filter(Boolean).join(', ')
      return {
        clienteId: c.id,
        nome: c.nome,
        endereco: endereco || cidade || 'Sem endereço cadastrado',
        cidade,
        mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || c.nome)}`,
        obras: obras.map((o) => ({ titulo: o.titulo, status: o.status, endereco: o.endereco })),
      }
    })
    .sort((a, b) => b.obras.length - a.obras.length || a.nome.localeCompare(b.nome))

  const obrasAtivas = d.obras.filter((o) => !OBRA_FECHADA.includes(o.status))

  return {
    totalClientes: d.clientes.length,
    obrasAtivas: obrasAtivas.length,
    obrasConcluidas: d.obras.filter((o) => o.status === '7-Concluído').length,
    negociacoes: d.obras.filter((o) => o.status === '1-Orçando' || o.status === '2-Projetando').length,
    pedidosAbertos: d.pedidos.filter((p) => !PEDIDO_FECHADO.includes(p.status)).length,
    pedidosAtrasados: atrasados.length,
    valorEmCurso: obrasAtivas.reduce((s, o) => s + o.valor, 0),
    valorConcluido: d.obras.filter((o) => o.status === '7-Concluído').reduce((s, o) => s + o.valor, 0),
    funil,
    pedidosPorStatus: statusPedidos,
    alertas,
    localizacoes,
  }
}
