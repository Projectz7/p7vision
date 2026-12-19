-- P7Vision — corrige autorização: e-mail vazio não pode liberar empresa.
-- Sem sessão do dono/gerente e sem token de funcionário, a RPC deve falhar.
CREATE OR REPLACE FUNCTION public.p7vision_empresas_do_admin()
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id FROM public.empresa
    WHERE coalesce(auth.jwt()->>'email', '') <> ''
      AND lower(coalesce(dono_email, '')) = lower(auth.jwt()->>'email')
  UNION
  SELECT f.empresa_id FROM public.funcionarios f
    WHERE coalesce(auth.jwt()->>'email', '') <> ''
      AND lower(coalesce(f.login, '')) = lower(auth.jwt()->>'email')
      AND f.is_gerente = true AND f.ativo = true
$$;

REVOKE ALL ON FUNCTION public.p7vision_empresas_do_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.p7vision_empresas_do_admin() TO anon, authenticated;
