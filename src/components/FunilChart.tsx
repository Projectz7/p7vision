import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Indicadores } from '../lib/data'
import { fmtBRL } from '../lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'

export function FunilChart({ k }: { k: Indicadores }) {
  const dados = k.funil.filter((f) => f.total > 0)

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Funil de negociação e serviços</CardTitle>
        <CardDescription>Obras por etapa — onde está cada negócio agora</CardDescription>
      </CardHeader>
      <CardContent>
        {dados.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
            Nenhuma obra cadastrada ainda.
          </div>
        ) : (
          <>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dados} layout="vertical" margin={{ top: 4, right: 20, left: 4, bottom: 4 }}>
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="label" width={96} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: any) => [`${value} obra(s)`, 'Total']} />
                  <Bar dataKey="total" radius={[0, 6, 6, 0]}>
                    {dados.map((d) => (
                      <Cell key={d.status} fill={d.cor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {dados.map((d) => (
                <div key={d.status} className="rounded-lg border px-3 py-2">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <span className="h-2 w-2 rounded-full" style={{ background: d.cor }} />
                    <span className="truncate">{d.label}</span>
                  </div>
                  <div className="mt-1 text-sm font-bold">
                    {d.total} <span className="font-normal text-muted-foreground">· {fmtBRL(d.valor)}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
