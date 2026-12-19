import { useEffect, useState } from 'react'
import { AlertTriangle, BarChart3, Lock, RefreshCw } from 'lucide-react'
import { resolverAcesso } from '../lib/auth'
import { carregarDados, carregarExecutivo, calcularIndicadores, EXECUTIVO_VAZIO, type Dados, type Indicadores, type Executivo } from '../lib/data'
import { BrandHeader } from '../components/BrandHeader'
import { KpiCards } from '../components/KpiCards'
import { FunilChart } from '../components/FunilChart'
import { PedidosPanel } from '../components/PedidosPanel'
import { ClientesPanel } from '../components/ClientesPanel'
import { AlertasPanel } from '../components/AlertasPanel'
import { EmDesenvolvimento } from '../components/EmDesenvolvimento'
import { PainelLeitura } from '../components/PainelLeitura'
import { PainelDecisao } from '../components/PainelDecisao'
import { CenterLoader } from '../components/ui/loader'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Tabs } from '../components/ui/tabs'

type Acesso = { empresaId: string; nome: string; isGerente: boolean; origem: 'auth' | 'token' }

export default function DashboardPage() {
  const [acesso, setAcesso] = useState<Acesso | 'loading' | null>('loading')
  const [dados, setDados] = useState<Dados | null>(null)
  const [indicadores, setIndicadores] = useState<Indicadores | null>(null)
  const [executivo, setExecutivo] = useState<Executivo>(EXECUTIVO_VAZIO)
  const [erro, setErro] = useState<string | null>(null)
  const [erroExec, setErroExec] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [tab, setTab] = useState('pedidos')

  const carregarVisaoExecutiva = async (empresaId: string) => {
    try {
      setExecutivo(await carregarExecutivo(empresaId))
      setErroExec(null)
    } catch (e: any) {
      setErroExec(e?.message || 'Não foi possível carregar a visão executiva.')
    }
  }

  useEffect(() => {
    let ativo = true
    ;(async () => {
      const a = await resolverAcesso()
      if (!ativo) return
      if (!a) {
        setAcesso(null)
        return
      }
      setAcesso(a)
      setCarregando(true)
      try {
        const d = await carregarDados(a.empresaId)
        if (!ativo) return
        setDados(d)
        setIndicadores(calcularIndicadores(d))
        void carregarVisaoExecutiva(a.empresaId)
      } catch (e: any) {
        if (!ativo) return
        setErro(e?.message || 'Falha ao carregar dados')
      } finally {
        if (ativo) setCarregando(false)
      }
    })()
    return () => {
      ativo = false
    }
  }, [])

  const recarregar = async () => {
    if (!acesso || typeof acesso === 'string' || carregando) return
    setCarregando(true)
    setErro(null)
    try {
      const d = await carregarDados(acesso.empresaId)
      setDados(d)
      setIndicadores(calcularIndicadores(d))
      void carregarVisaoExecutiva(acesso.empresaId)
    } catch (e: any) {
      setErro(e?.message || 'Falha ao recarregar')
    } finally {
      setCarregando(false)
    }
  }

  if (acesso === 'loading')
    return <CenterLoader msg="Verificando acesso..." />

  if (!acesso)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center bg-muted/30">
        <BarChart3 className="h-14 w-14 text-muted-foreground/50" />
        <h1 className="text-xl font-bold">P7Vision</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Nenhuma sessão ativa. Abra o P7Vision pela P7Store (dono/gerente via SSO ou funcionário por link de acesso).
        </p>
      </div>
    )

  if (carregando && !dados)
    return <CenterLoader msg="Carregando painel..." />

  if (erro && !dados)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center bg-muted/30">
        <AlertTriangle className="h-14 w-14 text-rose-500" />
        <h1 className="text-xl font-bold">Erro ao carregar</h1>
        <p className="max-w-md text-sm text-muted-foreground">{erro}</p>
        <Button onClick={recarregar} className="gap-2">
          <RefreshCw className="h-4 w-4" /> Tentar novamente
        </Button>
      </div>
    )

  const k = indicadores!
  const e = dados!.empresa

  // TypeScript narrowing: acesso is guaranteed to be Acesso here (not 'loading' and not null)
  const a = acesso as Acesso

  return (
    <div className="min-h-screen bg-background">
      <BrandHeader nomeEmpresa={e?.nome || 'Minha empresa'} logoUrl={e?.logoUrl || null} usuario={a.nome} />

      <div className="mx-auto mt-4 flex w-full max-w-7xl items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm sm:px-6">
        <Lock className="h-4 w-4 shrink-0 text-primary" />
        <p className="min-w-0 flex-1 text-muted-foreground">
          <span className="font-semibold text-foreground">Painel somente leitura.</span> Os dados vêm dos apps do ecossistema P7Store. Nenhum lançamento ou edição é feito aqui.
        </p>
      </div>

      <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6">
        {erroExec && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            Visão executiva: {erroExec}
          </div>
        )}
        {executivo.empresa ? <PainelDecisao e={executivo} /> : (
          <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">
            {erroExec ? 'Não foi possível carregar a visão executiva.' : 'Carregando visão executiva...'}
          </CardContent></Card>
        )}

        <div>
          <h2 className="mb-3 text-lg font-bold">Acompanhamento por etapa</h2>
          <KpiCards k={k} />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <FunilChart k={k} />
          <AlertasPanel alertas={k.alertas} />
        </div>

        <div className="mt-4">
          <Tabs
            value={tab}
            onValueChange={setTab}
            items={[
              { value: 'pedidos', label: 'Pedidos em produção' },
              { value: 'servicos', label: 'Pedidos de serviço' },
              { value: 'clientes', label: 'Clientes' },
              { value: 'fornecedores', label: 'Fornecedores' },
              { value: 'vendas', label: 'Vendas' },
              { value: 'obras', label: 'Obras' },
              { value: 'caixa', label: 'Caixa' },
              { value: 'integracoes', label: 'Integrações' },
            ]}
          >
            {tab === 'pedidos' && <PedidosPanel pedidos={dados!.pedidos} />}
            {tab === 'clientes' && <ClientesPanel localizacoes={k.localizacoes} />}
            {['servicos', 'fornecedores', 'vendas', 'obras', 'caixa'].includes(tab) && (
              <PainelLeitura dados={dados!} aba={tab} />
            )}
            {tab === 'integracoes' && (
              <div className="grid gap-4 md:grid-cols-2">
                <EmDesenvolvimento app="ServiFlux" descricao="Status de OS, agendas e deslocamentos da equipe de campo." />
                <EmDesenvolvimento app="DiGest" descricao="Financeiro, caixa e relatórios detalhados de receitas/despesas." />
                <EmDesenvolvimento app="PreciCalc" descricao="Orçamentos, composições de custo e precificação." />
                <EmDesenvolvimento app="PlanSeven" descricao="Planejamento de obras, cronogramas e BPO." />
              </div>
            )}
          </Tabs>
        </div>

        <footer className="mt-8 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
          <span>Dados somente leitura — sem lançamentos. Última atualização: {new Date().toLocaleString('pt-BR')}</span>
          <Button variant="ghost" size="sm" onClick={recarregar} disabled={carregando} className="gap-1">
            <RefreshCw className={carregando ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} /> Atualizar
          </Button>
        </footer>
      </main>
    </div>
  )
}
