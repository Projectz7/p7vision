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

export type Fornecedor = {
  id: string
  nome: string
  cnpj: string
  telefone: string
  email: string
  cidade: string
  ativo: boolean
  criadoEm: string
}

export type PedidoServico = {
  id: string
  titulo: string
  cliente: string
  status: string
  valor: number
  dataPreferida: string
  dataConfirmada: string
  finalizadoEm: string
  criadoEm: string
}

export type Venda = {
  id: string
  cupom: string
  cliente: string
  total: number
  custo: number
  formaPagamento: string
  status: string
  criadoEm: string
}

export type Lancamento = {
  id: string
  descricao: string
  categoria: string
  valor: number
  formaPagamento: string
  tipoMovimento: string
  criadoEm: string
}

export type Dados = {
  empresa: Empresa | null
  obras: Obra[]
  pedidos: Pedido[]
  pedidosServico: PedidoServico[]
  clientes: Cliente[]
  fornecedores: Fornecedor[]
  vendas: Venda[]
  lancamentos: Lancamento[]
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

function normFornecedor(r: any): Fornecedor | null {
  if (!r || typeof r !== 'object' || !txt(r.nome)) return null
  return {
    id: txt(r.id),
    nome: txt(r.nome),
    cnpj: txt(r.cnpj),
    telefone: txt(r.telefone),
    email: txt(r.email),
    cidade: txt(r.cidade),
    ativo: r.ativo !== false,
    criadoEm: data(r.created_at),
  }
}

function normPedidoServico(r: any): PedidoServico | null {
  if (!r || typeof r !== 'object') return null
  return {
    id: txt(r.id),
    titulo: txt(r.titulo) || 'Pedido de serviço',
    cliente: txt(r.cliente),
    status: txt(r.status) || 'Em aberto',
    valor: num(r.valor),
    dataPreferida: data(r.data_preferida),
    dataConfirmada: data(r.data_confirmada),
    finalizadoEm: data(r.finalizado_em),
    criadoEm: data(r.created_at),
  }
}

function normVenda(r: any): Venda | null {
  if (!r || typeof r !== 'object' || !txt(r.cupom)) return null
  return {
    id: txt(r.id),
    cupom: txt(r.cupom),
    cliente: txt(r.cliente) || 'Consumidor geral',
    total: num(r.total),
    custo: num(r.custo),
    formaPagamento: txt(r.forma_pagamento) || '—',
    status: txt(r.status) || 'concluida',
    criadoEm: typeof r.created_at === 'string' ? r.created_at : '',
  }
}

function normLancamento(r: any): Lancamento | null {
  if (!r || typeof r !== 'object' || !txt(r.id)) return null
  return {
    id: txt(r.id),
    descricao: txt(r.descricao) || txt(r.categoria) || 'Movimentação',
    categoria: txt(r.categoria),
    valor: num(r.valor),
    formaPagamento: txt(r.forma_pagamento),
    tipoMovimento: txt(r.tipo_movimento),
    criadoEm: typeof r.created_at === 'string' ? r.created_at : '',
  }
}

/** RPC única, security definer e SOMENTE LEITURA: dono/gerente (auth) e funcionário (token). */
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
    pedidosServico: arr(raw?.pedidos_servico, normPedidoServico),
    clientes: arr(raw?.clientes, normCliente),
    fornecedores: arr(raw?.fornecedores, normFornecedor),
    vendas: arr(raw?.vendas, normVenda),
    lancamentos: arr(raw?.lancamentos, normLancamento),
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
  totalFornecedores: number
  vendasConcluidas: number
  faturamentoVendas: number
  lucroVendas: number
  ticketMedio: number
  saldoCaixa: number
  pedidosServicoAbertos: number
  vendasPorForma: { forma: string; total: number }[]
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

  const vendasAtivas = d.vendas.filter((v) => v.status !== 'cancelada')
  const faturamentoVendas = vendasAtivas.reduce((s, v) => s + v.total, 0)
  const vendasHoje = vendasAtivas.filter((v) => v.criadoEm.slice(0, 10) === hoje)
  const saldoCaixa = d.lancamentos
    .filter((l) => l.tipoMovimento !== 'fechamento')
    .reduce((s, l) => s + l.valor, 0)
  const pedidosServicoAbertos = d.pedidosServico.filter((p) =>
    !['Concluído', 'Finalizado', 'Cancelado', 'concluido'].some((x) => p.status.toLowerCase().includes(x.toLowerCase())),
  ).length
  const formas = Array.from(new Set(vendasAtivas.map((v) => v.formaPagamento).filter(Boolean))).sort()
  const vendasPorForma = formas.map((forma) => ({
    forma,
    total: vendasAtivas.filter((v) => v.formaPagamento === forma).reduce((s, v) => s + v.total, 0),
  }))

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
    totalFornecedores: d.fornecedores.length,
    vendasConcluidas: vendasHoje.length,
    faturamentoVendas,
    lucroVendas: vendasAtivas.reduce((s, v) => s + Math.max(0, v.total - v.custo), 0),
    ticketMedio: vendasAtivas.length ? faturamentoVendas / vendasAtivas.length : 0,
    saldoCaixa,
    pedidosServicoAbertos,
    vendasPorForma,
    alertas,
    localizacoes,
  }
}

// ---------------------------------------------------------------------------
// Visão Executiva — indicadores agregados no banco (somente leitura).
// ---------------------------------------------------------------------------

export type Executivo = {
  empresa: { id: string; nome: string; subtitle: string } | null
  geradoEm: string
  financeiro: {
    receitaBruta: number
    custoServicos: number
    maoObra: number
    material: number
    despesas: number
    resultado: number
    margem: number
  }
  fluxoMensal: { mes: string; entradas: number; saidas: number; saldo: number }[]
  pipeline: { status: string; total: number; valor: number }[]
  topClientes: { cliente: string; obras: number; valorContrato: number; aCobrar: number }[]
  recebidoClientes: { cliente: string; recebido: number; lancamentos: number }[]
  operacao: {
    obrasAtivas: number
    pedidosAbertos: number
    tarefasTotal: number
    tarefasAtrasadas: number
    progressoMedio: number
    aCobrar: number
  }
  mercatto: {
    faturamento: number
    vendas: number
    lucro: number
    ticket: number
    estoqueBaixo: number
    valorEstoque: number
    compras: number
    fornecedores: number
  }
  vendasPorForma: { forma: string; total: number; vendas: number }[]
  alertas: { tipo: string; titulo: string; detalhe: string; valor: number; prioridade: number }[]
}

const arrNum = (v: unknown, fn: (r: any) => any): any[] =>
  Array.isArray(v) ? v.map(fn).filter((x) => x !== null) : []

export const EXECUTIVO_VAZIO: Executivo = {
  empresa: null,
  geradoEm: '',
  financeiro: { receitaBruta: 0, custoServicos: 0, maoObra: 0, material: 0, despesas: 0, resultado: 0, margem: 0 },
  fluxoMensal: [],
  pipeline: [],
  topClientes: [],
  recebidoClientes: [],
  operacao: { obrasAtivas: 0, pedidosAbertos: 0, tarefasTotal: 0, tarefasAtrasadas: 0, progressoMedio: 0, aCobrar: 0 },
  mercatto: { faturamento: 0, vendas: 0, lucro: 0, ticket: 0, estoqueBaixo: 0, valorEstoque: 0, compras: 0, fornecedores: 0 },
  vendasPorForma: [],
  alertas: [],
}

/** RPC agregada: toda a decisão é calculada no banco, sem escrita. */
export async function carregarExecutivo(empresaId: string): Promise<Executivo> {
  const { data, error } = await supabase.rpc('p7vision_executivo', { p_empresa: empresaId })
  if (error) throw new Error(error.message)
  const raw: any = typeof data === 'string' ? JSON.parse(data) : data
  const f = raw?.financeiro || {}
  const o = raw?.operacao || {}
  const m = raw?.mercatto || {}
  return {
    empresa: raw?.empresa ? {
      id: txt(raw.empresa.id),
      nome: txt(raw.empresa.nome),
      subtitle: txt(raw.empresa.subtitle),
    } : null,
    geradoEm: txt(raw?.gerado_em),
    financeiro: {
      receitaBruta: num(f.receita_bruta),
      custoServicos: num(f.custo_servicos),
      maoObra: num(f.mao_obra),
      material: num(f.material),
      despesas: num(f.despesas),
      resultado: num(f.resultado),
      margem: num(f.margem),
    },
    fluxoMensal: arrNum(raw?.fluxo_mensal, (r) => ({
      mes: txt(r.mes), entradas: num(r.entradas), saidas: num(r.saidas), saldo: num(r.saldo),
    })),
    pipeline: arrNum(raw?.pipeline, (r) => ({
      status: txt(r.status), total: num(r.total), valor: num(r.valor),
    })),
    topClientes: arrNum(raw?.top_clientes, (r) => ({
      cliente: txt(r.cliente), obras: num(r.obras), valorContrato: num(r.valor_contrato), aCobrar: num(r.a_cobrar),
    })),
    recebidoClientes: arrNum(raw?.recebido_clientes, (r) => ({
      cliente: txt(r.cliente), recebido: num(r.recebido), lancamentos: num(r.lancamentos),
    })),
    operacao: {
      obrasAtivas: num(o.obras_ativas),
      pedidosAbertos: num(o.pedidos_abertos),
      tarefasTotal: num(o.tarefas_total),
      tarefasAtrasadas: num(o.tarefas_atrasadas),
      progressoMedio: num(o.progresso_medio),
      aCobrar: num(o.a_cobrar),
    },
    mercatto: {
      faturamento: num(m.faturamento),
      vendas: num(m.vendas),
      lucro: num(m.lucro),
      ticket: num(m.ticket),
      estoqueBaixo: num(m.estoque_baixo),
      valorEstoque: num(m.valor_estoque),
      compras: num(m.compras),
      fornecedores: num(m.fornecedores),
    },
    vendasPorForma: arrNum(raw?.vendas_por_forma, (r) => ({
      forma: txt(r.forma), total: num(r.total), vendas: num(r.vendas),
    })),
    alertas: arrNum(raw?.alertas, (r) => ({
      tipo: txt(r.tipo), titulo: txt(r.titulo), detalhe: txt(r.detalhe),
      valor: num(r.valor), prioridade: num(r.prioridade),
    })),
  }
}
