import type { ReactNode } from 'react'
import type { BadgeTone } from '../lib/utils'
import { fmtBRL, fmtData } from '../lib/utils'
import type { Dados } from '../lib/data'
import { Badge } from './ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'

const tons: Record<string, BadgeTone> = {
  concluido: 'success', concluído: 'success', instalado: 'success', entregue: 'success', ativo: 'success',
  andamento: 'default', aprovado: 'default', producao: 'default',
  orcando: 'secondary', orçando: 'secondary', projetando: 'secondary',
  atrasado: 'destructive', cancelado: 'destructive', cobranca: 'destructive',
}

function tone(s: string): BadgeTone {
  const chave = s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return tons[chave] || 'outline'
}

function Vazio({ mensagem }: { mensagem: string }) {
  return <div className="flex h-32 items-center justify-center text-center text-sm text-muted-foreground">{mensagem}</div>
}

function Bloco({
  titulo,
  descricao,
  colunas,
  linhas,
  vazio,
}: {
  titulo: string
  descricao: string
  colunas: string[]
  linhas: ReactNode[][]
  vazio: string
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>{titulo}</CardTitle>
        <CardDescription>{descricao}</CardDescription>
      </CardHeader>
      <CardContent>
        {linhas.length === 0 ? <Vazio mensagem={vazio} /> : (
          <div className="max-h-[460px] overflow-auto scrollbar-thin">
            <Table>
              <TableHeader>
                <TableRow>{colunas.map((c) => <TableHead key={c}>{c}</TableHead>)}</TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map((linha, i) => (
                  <TableRow key={i}>{linha.map((celula, j) => <TableCell key={j}>{celula}</TableCell>)}</TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** Painel de consulta: todos os dados vêm da RPC somente leitura. */
export function PainelLeitura({ dados, aba }: { dados: Dados; aba: string }) {
  if (aba === 'fornecedores') {
    return (
      <Bloco
        titulo="Fornecedores"
        descricao="Cadastro compartilhado com o P7Mercatto — somente consulta"
        colunas={['Nome', 'CNPJ', 'Contato', 'Cidade', 'Status', 'Desde']}
        vazio="Nenhum fornecedor cadastrado ainda."
        linhas={dados.fornecedores.map((f) => [
          <span className="font-medium">{f.nome}</span>,
          f.cnpj || '—',
          f.telefone || f.email || '—',
          f.cidade || '—',
          <Badge tone={f.ativo ? 'success' : 'outline'}>{f.ativo ? 'Ativo' : 'Inativo'}</Badge>,
          fmtData(f.criadoEm),
        ])}
      />
    )
  }

  if (aba === 'vendas') {
    const canceladas = dados.vendas.filter((v) => v.status === 'cancelada').length
    return (
      <Bloco
        titulo="Vendas registradas"
        descricao={`${dados.vendas.length} cupom(ns) · ${canceladas} cancelado(s) · origem: P7Mercatto`}
        colunas={['Cupom', 'Data', 'Cliente', 'Pagamento', 'Total', 'Status']}
        vazio="Nenhuma venda registrada ainda."
        linhas={dados.vendas.map((v) => [
          <span className="font-medium">{v.cupom}</span>,
          fmtData(v.criadoEm),
          v.cliente,
          v.formaPagamento,
          <span className="font-medium">{fmtBRL(v.total)}</span>,
          <Badge tone={v.status === 'cancelada' ? 'destructive' : 'success'}>{v.status}</Badge>,
        ])}
      />
    )
  }

  if (aba === 'servicos') {
    return (
      <Bloco
        titulo="Pedidos de serviço"
        descricao="Pedimentos publicos e agendamentos — status atual de cada um"
        colunas={['Pedido', 'Cliente', 'Status', 'Valor', 'Preferência', 'Criado']}
        vazio="Nenhum pedido de serviço cadastrado."
        linhas={dados.pedidosServico.map((p) => [
          <span className="font-medium">{p.titulo}</span>,
          p.cliente || '—',
          <Badge tone={tone(p.status)}>{p.status}</Badge>,
          fmtBRL(p.valor),
          p.dataPreferida || '—',
          fmtData(p.criadoEm),
        ])}
      />
    )
  }

  if (aba === 'obras') {
    return (
      <Bloco
        titulo="Obras e etapas"
        descricao="Em que pé está cada obra, com responsável e valor previsto"
        colunas={['Obra', 'Cliente', 'Etapa', 'Responsável', 'Previsão', 'Valor']}
        vazio="Nenhuma obra cadastrada."
        linhas={dados.obras.map((o) => [
          <span className="font-medium">{o.titulo}</span>,
          o.cliente || '—',
          <Badge tone={tone(o.status)}>{o.status || 'Sem etapa'}</Badge>,
          o.responsavel || '—',
          o.dataPrevisaoFim || '—',
          fmtBRL(o.valor),
        ])}
      />
    )
  }

  if (aba === 'caixa') {
    return (
      <Bloco
        titulo="Movimentações de caixa"
        descricao="Entradas, vendas e despesas registradas pelos apps do ecossistema"
        colunas={['Data', 'Descrição', 'Categoria', 'Forma', 'Tipo', 'Valor']}
        vazio="Nenhuma movimentação de caixa registrada."
        linhas={dados.lancamentos.slice(0, 150).map((l) => [
          fmtData(l.criadoEm),
          l.descricao,
          l.categoria || '—',
          l.formaPagamento || '—',
          l.tipoMovimento || '—',
          <span className={l.valor >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{fmtBRL(l.valor)}</span>,
        ])}
      />
    )
  }

  return <Vazio mensagem="Selecione uma aba para consultar os dados." />
}
