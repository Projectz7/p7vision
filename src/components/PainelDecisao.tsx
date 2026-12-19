import type { ReactNode } from 'react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { ArrowDownRight, ArrowUpRight, CircleDollarSign, Clock3, PackageCheck, TriangleAlert } from 'lucide-react'
import type { BadgeTone } from '../lib/utils'
import { fmtBRL } from '../lib/utils'
import type { Executivo } from '../lib/data'
import { Badge } from './ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'

const CORES = ['#4f46e5', '#06b6d4', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6', '#64748b']

const tonsAlerta: Record<string, BadgeTone> = {
  obra_atrasada: 'destructive',
  cobranca: 'warning',
  pedido_atrasado: 'destructive',
  tarefa_atrasada: 'warning',
  estoque_baixo: 'secondary',
}

const nomesAlerta: Record<string, string> = {
  obra_atrasada: 'Obra atrasada',
  cobranca: 'Cobrança',
  pedido_atrasado: 'Pedido atrasado',
  tarefa_atrasada: 'Tarefa atrasada',
  estoque_baixo: 'Estoque baixo',
}

function MiniKpi({
  label, valor, nota, icon, tom,
}: {
  label: string
  valor: string
  nota: string
  icon: ReactNode
  tom: string
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="flex items-start gap-3 p-4">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tom}`}>{icon}</div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="truncate text-xl font-bold leading-tight">{valor}</p>
          <p className="truncate text-[11px] text-muted-foreground">{nota}</p>
        </div>
      </CardContent>
    </Card>
  )
}

const tooltipStyle = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 10,
  color: 'hsl(var(--foreground))',
  fontSize: 12,
}

/** Visão do dono: indicadores agregados, gráficos e alertas que pedem decisão. */
export function PainelDecisao({ e }: { e: Executivo }) {
  const f = e.financeiro
  const op = e.operacao
  const mc = e.mercatto
  const fluxo = e.fluxoMensal.map((m) => ({ ...m, nome: m.mes.slice(5) + '/' + m.mes.slice(2, 4) }))
  const pipeline = [...e.pipeline].sort((a, b) => b.valor - a.valor).slice(0, 8)
  const formas = e.vendasPorForma.filter((v) => v.total > 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">Visão Executiva</h2>
          <p className="text-xs text-muted-foreground">
            Dados consolidados de DiGest, PlanSeven e P7Mercatto · atualizado {e.geradoEm ? new Date(e.geradoEm).toLocaleString('pt-BR') : '—'}
          </p>
        </div>
        <Badge tone="outline">Somente leitura</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <MiniKpi label="Receita bruta" valor={fmtBRL(f.receitaBruta)} nota="prestação de serviços" icon={<CircleDollarSign className="h-5 w-5" />} tom="text-emerald-600 bg-emerald-50" />
        <MiniKpi label="Resultado" valor={fmtBRL(f.resultado)} nota={`margem ${f.margem.toFixed(1)}%`} icon={f.resultado >= 0 ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />} tom={f.resultado >= 0 ? 'text-emerald-600 bg-emerald-50' : 'text-rose-600 bg-rose-50'} />
        <MiniKpi label="A cobrar" valor={fmtBRL(op.aCobrar)} nota="obras em cobrança" icon={<CircleDollarSign className="h-5 w-5" />} tom="text-amber-600 bg-amber-50" />
        <MiniKpi label="Obras ativas" valor={String(op.obrasAtivas)} nota={`${op.pedidosAbertos} pedidos abertos`} icon={<PackageCheck className="h-5 w-5" />} tom="text-indigo-600 bg-indigo-50" />
        <MiniKpi label="Tarefas atrasadas" valor={String(op.tarefasAtrasadas)} nota={`de ${op.tarefasTotal} · progresso ${op.progressoMedio.toFixed(0)}%`} icon={<Clock3 className="h-5 w-5" />} tom={op.tarefasAtrasadas > 0 ? 'text-rose-600 bg-rose-50' : 'text-teal-600 bg-teal-50'} />
        <MiniKpi label="Vendas (Mercatto)" valor={fmtBRL(mc.faturamento)} nota={`${mc.vendas} vendas · lucro ${fmtBRL(mc.lucro)}`} icon={<CircleDollarSign className="h-5 w-5" />} tom="text-orange-600 bg-orange-50" />
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader className="pb-2">
            <CardTitle>Fluxo de caixa — últimos 6 meses</CardTitle>
            <CardDescription>Entradas, saídas e saldo por mês</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={fluxo} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="entradas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} vertical={false} />
                  <XAxis dataKey="nome" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={70} tickFormatter={(v) => `${Number(v) / 1000}k`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [fmtBRL(Number(v)), String(n)]} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="entradas" name="Entradas" stroke="#10b981" fill="url(#entradas)" strokeWidth={2} />
                  <Area type="monotone" dataKey="saidas" name="Saídas" stroke="#f43f5e" fill="transparent" strokeWidth={2} />
                  <Area type="monotone" dataKey="saldo" name="Saldo" stroke="#4f46e5" fill="transparent" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle>Resultado do período</CardTitle>
            <CardDescription>DRE simplificado a partir do caixa</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {[
              ['Receita bruta', f.receitaBruta, 'text-emerald-600'],
              ['(-) Mão de obra', -f.maoObra, 'text-rose-600'],
              ['(-) Material aplicado', -f.material, 'text-rose-600'],
              ['(-) Despesas e impostos', -f.despesas, 'text-rose-600'],
            ].map(([label, valor, cor]) => (
              <div key={String(label)} className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{label}</span>
                <span className={`font-medium ${cor}`}>{fmtBRL(Number(valor))}</span>
              </div>
            ))}
            <div className="mt-2 flex items-center justify-between border-t pt-2 font-bold">
              <span>Resultado líquido</span>
              <span className={f.resultado >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{fmtBRL(f.resultado)}</span>
            </div>
            <div className="text-right text-xs text-muted-foreground">Margem: {f.margem.toFixed(1)}%</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle>Pipeline de obras</CardTitle>
            <CardDescription>Valor por etapa — onde está o faturamento futuro</CardDescription>
          </CardHeader>
          <CardContent>
            {pipeline.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">Sem obras cadastradas.</p> : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipeline} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => `${Number(v) / 1000}k`} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="status" width={96} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v) => [fmtBRL(Number(v)), 'Valor previsto']} />
                    <Bar dataKey="valor" name="Valor" radius={[0, 6, 6, 0]}>
                      {pipeline.map((_, i) => <Cell key={i} fill={CORES[i % CORES.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle>Clientes que mais pagaram</CardTitle>
            <CardDescription>Concentração de receita por cliente</CardDescription>
          </CardHeader>
          <CardContent>
            {e.recebidoClientes.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">Sem recebimentos por obra.</p> : (
              <div className="max-h-64 space-y-2 overflow-auto">
                {e.recebidoClientes.map((c, i) => {
                  const max = e.recebidoClientes[0]?.recebido || 1
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium">{c.cliente}</span>
                        <span className="shrink-0 text-muted-foreground">{fmtBRL(c.recebido)}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(4, c.recebido / max * 100)}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader className="pb-2">
            <CardTitle>Mercatto</CardTitle>
            <CardDescription>Vendas e estoque do mercado</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Ticket médio</span><span className="font-semibold">{fmtBRL(mc.ticket)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Valor em estoque</span><span className="font-semibold">{fmtBRL(mc.valorEstoque)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Compras</span><span className="font-semibold">{fmtBRL(mc.compras)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Estoque baixo</span><Badge tone={mc.estoqueBaixo ? 'warning' : 'success'}>{mc.estoqueBaixo} itens</Badge></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Fornecedores</span><span className="font-semibold">{mc.fornecedores}</span></div>
            {formas.length > 0 && (
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={formas} dataKey="total" nameKey="forma" innerRadius={32} outerRadius={58} paddingAngle={2}>
                      {formas.map((_, i) => <Cell key={i} fill={CORES[i % CORES.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtBRL(Number(v))} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Decisões pendentes</CardTitle>
          <CardDescription>Alertas priorizados — ordene por impacto financeiro</CardDescription>
        </CardHeader>
        <CardContent>
          {e.alertas.length === 0 ? (
            <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">Nenhum alerta aberto. Tudo em dia.</div>
          ) : (
            <div className="max-h-72 space-y-2 overflow-auto">
              {e.alertas.map((a, i) => (
                <div key={i} className="flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 text-sm">
                  <TriangleAlert className="h-4 w-4 shrink-0 text-amber-500" />
                  <Badge tone={tonsAlerta[a.tipo] || 'outline'}>{nomesAlerta[a.tipo] || a.tipo}</Badge>
                  <span className="min-w-0 flex-1 truncate font-medium">{a.titulo}</span>
                  <span className="truncate text-xs text-muted-foreground">{a.detalhe}</span>
                  {a.valor > 0 && <span className="money font-semibold text-rose-600">{fmtBRL(a.valor)}</span>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Maiores contratos por cliente</CardTitle>
          <CardDescription>Base de planejamento e cobrança</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {e.topClientes.length === 0 ? <p className="p-6 text-sm text-muted-foreground">Sem contratos cadastrados.</p> : (
            <div className="max-h-64 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="text-right">Obras</TableHead>
                    <TableHead className="text-right">Valor contrato</TableHead>
                    <TableHead className="text-right">A cobrar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {e.topClientes.map((c, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{c.cliente}</TableCell>
                      <TableCell className="text-right">{c.obras}</TableCell>
                      <TableCell className="text-right font-medium">{fmtBRL(c.valorContrato)}</TableCell>
                      <TableCell className={`text-right ${c.aCobrar > 0 ? 'text-rose-600' : 'text-muted-foreground'}`}>{fmtBRL(c.aCobrar)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
