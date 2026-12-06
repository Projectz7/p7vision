import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { XCircle } from 'lucide-react'
import { supabase, setEmpresaToken } from '../lib/supabase'
import { salvarSessao } from '../lib/session'
import { CenterLoader } from '../components/ui/loader'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default function AccessPage() {
  const { token } = useParams()
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!token) {
      setErro('Link inválido.')
      return
    }
    let ativo = true
    ;(async () => {
      const { data, error } = await supabase.rpc('validar_app_token', {
        p_token: token,
        p_app_id: 'p7vision',
      })
      if (!ativo) return
      const row: any = typeof data === 'string' ? JSON.parse(data) : data
      if (error || !row || row.error) {
        setErro(row?.error || 'Erro ao validar acesso.')
        return
      }
      const empresaId = String(row.empresa_id || '')
      if (!UUID.test(empresaId)) {
        setErro('Empresa inválida no link.')
        return
      }
      salvarSessao({
        id: String(row.id || ''),
        nome: String(row.nome || ''),
        isGerente: !!row.is_gerente,
        empresaId,
        token,
      })
      setEmpresaToken(token)
      window.location.replace('/')
    })()
    return () => {
      ativo = false
    }
  }, [token])

  if (erro)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <XCircle className="h-12 w-12 text-red-500" />
        <h1 className="text-xl font-bold">Acesso Inválido</h1>
        <p className="max-w-md text-sm text-muted-foreground">{erro}</p>
        <p className="text-xs text-muted-foreground">Abra o P7Vision pela P7Store.</p>
      </div>
    )
  return <CenterLoader msg="Validando acesso..." />
}
