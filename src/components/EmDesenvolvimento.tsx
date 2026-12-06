import { Rocket } from 'lucide-react'
import { Card, CardContent } from './ui/card'

/** Padrão do ecossistema: área que depende de outro app nunca quebra. */
export function EmDesenvolvimento({
  app,
  descricao = 'Esta área reúne dados de outro aplicativo do ecossistema.',
}: {
  app: string
  descricao?: string
}) {
  return (
    <Card className="border-dashed border-2 border-primary/30 bg-gradient-to-br from-primary/5 via-background to-cyan-500/5">
      <CardContent className="flex flex-col items-center justify-center gap-2 py-14 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Rocket className="h-7 w-7" />
        </div>
        <div className="text-sm font-medium text-primary">Em breve</div>
        <div className="text-lg font-semibold">Integração com outro App — Em desenvolvimento</div>
        <div className="text-sm text-muted-foreground">Conectando ao {app}</div>
        <p className="mt-2 max-w-md text-xs text-muted-foreground">{descricao}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          O restante do painel segue funcionando normalmente.
        </p>
      </CardContent>
    </Card>
  )
}
