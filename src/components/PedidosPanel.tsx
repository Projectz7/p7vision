import type { BadgeTone } from '../lib/utils'
import { fmtBRL } from '../lib/utils'
import type { Pedido } from '../lib/data'
import { Badge } from './ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'

const TONES: Record<string, BadgeTone> = {
  Produzir: 'secondary',
  Cortado: 'warning',
  Montado: 'default',
  Entregue: 'success',
  Instalado: 'success',
  'Concluído': 'success',
}

export function PedidosPanel({ pedidos }: { pedidos: Pedido[] }) {
  const hoje = new Date().toISOString().slice(0, 10)
  const resumo = Array.from(new Set(pedidos.map((p) => p.status).filter(Boolean)))
    .sort()
    .map((s) => `${s}: ${pedidos.filter((p) => p.status === s).length}`)
    .join(' · ')

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Pedidos em produção</CardTitle>
        <CardDescription>Etapa e prazo de cada pedido — sem lançamentos financeiros</CardDescription>
      </CardHeader>
      <CardContent>
        {pedidos.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            Nenhum pedido de produção cadastrado.
          </div>
        ) : (
          <div className="max-h-[440px] overflow-auto scrollbar-thin">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pedido</TableHead>
                  <TableHead>Cliente / Obra</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pedidos.map((p) => {
                  const atrasado = !!p.dataPrevisaoEntrega && p.dataPrevisaoEntrega < hoje && !['Concluído', 'Instalado'].includes(p.status)
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.numero || '#' + p.id.slice(0, 6)}</TableCell>
                      <TableCell className="max-w-[220px] truncate">
                        {p.cliente || '—'}
                        {p.obraId && <span className="block truncate text-[11px] text-muted-foreground">{p.obraId.slice(0, 8)}</span>}
                      </TableCell>
                      <TableCell>
                        <Badge tone={TONES[p.status] || 'outline'}>{p.status || 'Sem status'}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className={atrasado ? 'font-medium text-rose-600' : ''}>
                          {p.dataPrevisaoEntrega || '—'}
                          {atrasado && <span className="ml-1 text-[10px]">atrasado</span>}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{fmtBRL(p.valor)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
        {resumo && <p className="mt-3 text-[11px] text-muted-foreground">{resumo}</p>}
      </CardContent>
    </Card>
  )
}
