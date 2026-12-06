import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { CSSProperties } from 'react'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const TZ = 'America/Sao_Paulo'

export function fmtHora(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TZ }).format(new Date(iso))
}

export function fmtData(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: TZ }).format(new Date(iso))
}

export function fmtDataHora(iso: string): string {
  return `${fmtData(iso)} ${fmtHora(iso)}`
}

export function fmtBRL(v: number | null | undefined): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v ?? 0))
}

export function hojeISO(): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: TZ,
  }).format(new Date())
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const DIAS_ABREV = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export type BadgeTone = 'default' | 'success' | 'warning' | 'destructive' | 'secondary' | 'outline'

export const STATUS_AGENDAMENTO: Record<string, { label: string; tone: BadgeTone }> = {
  pendente: { label: 'Pendente', tone: 'warning' },
  confirmado: { label: 'Confirmado', tone: 'success' },
  em_atendimento: { label: 'Em atendimento', tone: 'default' },
  concluido: { label: 'Concluído', tone: 'secondary' },
  cancelado: { label: 'Cancelado', tone: 'destructive' },
  faltou: { label: 'Não compareceu', tone: 'destructive' },
}

export const STATUS_PAGAMENTO: Record<string, { label: string; tone: BadgeTone }> = {
  nao_requerido: { label: 'Sem cobrança', tone: 'secondary' },
  pendente: { label: 'Pagamento pendente', tone: 'warning' },
  pago: { label: 'Pago', tone: 'success' },
}

export function brandVars(e: {
  cor_primaria?: string | null
  cor_secundaria?: string | null
  cor_acento?: string | null
}): CSSProperties {
  return {
    ['--brand' as string]: e.cor_primaria || '#4f46e5',
    ['--brand-2' as string]: e.cor_secundaria || '#6366f1',
    ['--brand-accent' as string]: e.cor_acento || '#f59e0b',
    ['--brand-contrast' as string]: '#ffffff',
  } as CSSProperties
}

export function traduzErroRpc(msg: string): string {
  if (msg.includes('HORARIO_INDISPONIVEL')) return 'Esse horário acabou de ser ocupado. Escolha outro.'
  if (msg.includes('NOME_INVALIDO')) return 'Informe seu nome completo.'
  if (msg.includes('TELEFONE_INVALIDO')) return 'Informe um telefone válido com DDD.'
  if (msg.includes('HORARIO_INVALIDO')) return 'Horário inválido.'
  if (msg.includes('SERVICO_INVALIDO')) return 'Serviço indisponível.'
  if (msg.includes('PROFISSIONAL_INVALIDO')) return 'Profissional indisponível.'
  if (msg.includes('EMPRESA_INVALIDA')) return 'Empresa inválida.'
  if (msg.includes('AGENDAMENTO_NAO_ENCONTRADO')) return 'Agendamento não encontrado.'
  if (msg.includes('CANCELAMENTO_NAO_PERMITIDO')) return 'Cancelamento não permitido para este agendamento.'
  return 'Ocorreu um erro. Tente novamente.'
}

export function traduzErroAuth(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (msg.includes('Email not confirmed')) return 'Confirme seu e-mail antes de entrar.'
  if (msg.includes('already registered')) return 'Este e-mail já possui conta.'
  if (msg.includes('Password')) return 'A senha deve ter pelo menos 6 caracteres.'
  return msg
}
