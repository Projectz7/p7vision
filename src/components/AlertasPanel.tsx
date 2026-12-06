import { AlertTriangle, CalendarClock, CreditCard } from 'lucide-react'
import type { Alerta } from '../lib/data'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'

const ICONES = {
  atraso: AlertTriangle,
  cobranca: CreditCard,
  sem_previsao: CalendarClock,
}

const CORES = {
  atraso: 'bg-rose-50 text-rose-600',
  cobranca: 'bg-amber-50 text-amber-600',
  sem_previsao: 'bg-indigo-50 text-indigo-600',
}

export function AlertasPanel({ alertas }: { alertas: Alerta[] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Pontos de atenção</CardTitle>
        <CardDescription>Para você decidir — nenhuma ação é executada aqui</CardDescription>
      </CardHeader>
      <CardContent>
        {alertas.length === 0 ? (
          <div className="flex h-24 items-center justify-center text-sm text-emerald-700">
            Nenhum alerta no momento. Tudo em dia.
          </div>
        ) : (
          <ul className="max-h-[380px] space-y-2 overflow-auto scrollbar-thin">
            {alertas.map((a) => {
              const Icon = ICONES[a.tipo] || AlertTriangle
              return (
                <li key={a.id} className="flex items-start gap-3 rounded-lg border px-3 py-2">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${CORES[a.tipo] || CORES.atraso}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.titulo}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.detalhe}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
