import { AlertTriangle, BriefcaseBusiness, Handshake, Package, Users, Wallet } from 'lucide-react'
import type { Indicadores } from '../lib/data'
import { fmtBRL } from '../lib/utils'
import { Card, CardContent } from './ui/card'

type Item = { label: string; valor: string; nota: string; icon: typeof Users; cor: string }

export function KpiCards({ k }: { k: Indicadores }) {
  const itens: Item[] = [
    { label: 'Clientes', valor: String(k.totalClientes), nota: 'cadastros ativos', icon: Users, cor: 'text-indigo-600 bg-indigo-50' },
    { label: 'Negociações', valor: String(k.negociacoes), nota: 'orçando e projetando', icon: Handshake, cor: 'text-sky-600 bg-sky-50' },
    { label: 'Obras em curso', valor: String(k.obrasAtivas), nota: `${k.obrasConcluidas} concluídas`, icon: BriefcaseBusiness, cor: 'text-violet-600 bg-violet-50' },
    { label: 'Pedidos abertos', valor: String(k.pedidosAbertos), nota: 'em produção/entrega', icon: Package, cor: 'text-amber-600 bg-amber-50' },
    { label: 'Atrasos', valor: String(k.pedidosAtrasados), nota: 'prazo vencido', icon: AlertTriangle, cor: 'text-rose-600 bg-rose-50' },
    { label: 'Em andamento', valor: fmtBRL(k.valorEmCurso), nota: `concluído: ${fmtBRL(k.valorConcluido)}`, icon: Wallet, cor: 'text-emerald-600 bg-emerald-50' },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {itens.map((item) => {
        const Icon = item.icon
        return (
          <Card key={item.label} className="overflow-hidden">
            <CardContent className="flex items-start gap-3 p-4">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.cor}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{item.label}</p>
                <p className="truncate text-xl font-bold leading-tight">{item.valor}</p>
                <p className="truncate text-[11px] text-muted-foreground">{item.nota}</p>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
