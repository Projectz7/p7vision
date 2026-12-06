import { BarChart3, Lock } from 'lucide-react'
import { Badge } from './ui/badge'

export function BrandHeader({
  nomeEmpresa,
  logoUrl,
  usuario,
}: {
  nomeEmpresa: string
  logoUrl: string | null
  usuario: string
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-gradient-to-r from-indigo-700 via-violet-700 to-indigo-800 text-white shadow-lg">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-9 w-9 rounded-lg object-contain" />
          ) : (
            <BarChart3 className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold leading-tight">P7Vision</span>
            <Badge tone="secondary" className="border-white/20 bg-white/15 text-white">
              <Lock className="mr-1 h-3 w-3" /> Somente leitura
            </Badge>
          </div>
          <p className="truncate text-xs text-white/75">{nomeEmpresa}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-white/85">
          <span className="hidden sm:inline">Acesso pela P7Store</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[11px] font-semibold uppercase ring-1 ring-white/25">
            {(usuario || 'G').slice(0, 2)}
          </div>
        </div>
      </div>
    </header>
  )
}
