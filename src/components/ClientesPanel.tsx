import { useMemo, useState } from 'react'
import { ExternalLink, MapPin, Search } from 'lucide-react'
import type { Indicadores } from '../lib/data'
import { Badge } from './ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'

export function ClientesPanel({ localizacoes }: { localizacoes: Indicadores['localizacoes'] }) {
  const [busca, setBusca] = useState('')

  const itens = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return localizacoes
    return localizacoes.filter(
      (c) =>
        c.nome.toLowerCase().includes(termo) ||
        c.endereco.toLowerCase().includes(termo) ||
        c.cidade.toLowerCase().includes(termo) ||
        c.obras.some((o) => o.titulo.toLowerCase().includes(termo))
    )
  }, [busca, localizacoes])

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Onde está cada cliente</CardTitle>
        <CardDescription>Localização e obras vinculadas — endereços já cadastrados no P7Store</CardDescription>
        <div className="relative mt-2 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar cliente, obra ou cidade"
            className="pl-9"
          />
        </div>
      </CardHeader>
      <CardContent>
        {itens.length === 0 ? (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            Nenhum cliente encontrado.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {itens.map((c) => (
              <div key={c.clienteId} className="flex flex-col rounded-lg border p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{c.nome}</p>
                    <p className="flex items-start gap-1 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                      <span className="line-clamp-2">{c.endereco}</span>
                    </p>
                  </div>
                  <a
                    href={c.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex shrink-0 items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                  >
                    Ver mapa <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {c.obras.length === 0 ? (
                    <Badge tone="outline">Sem obra vinculada</Badge>
                  ) : (
                    c.obras.map((o, i) => (
                      <Badge key={`${o.titulo}-${i}`} tone="secondary" className="max-w-full truncate">
                        {o.titulo} · {o.status}
                      </Badge>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
