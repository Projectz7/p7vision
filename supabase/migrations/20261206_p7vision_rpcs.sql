-- P7Vision — resolução de empresa no MESMO banco do P7Store (pnijzmqygibhwbcnkklm).
-- Nenhuma tabela nova. RPCs espelham o padrão horacerta_empresas_do_admin().
-- Dono: empresa.dono_email = e-mail do JWT.
-- Gerente: funcionarios.login = e-mail do JWT, is_gerente = true e ativo = true.

create or replace function public.p7vision_empresas_do_admin()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select id from public.empresa
    where lower(coalesce(dono_email, '')) = lower(coalesce(auth.jwt()->>'email', ''))
  union
  select f.empresa_id from public.funcionarios f
    where lower(coalesce(f.login, '')) = lower(coalesce(auth.jwt()->>'email', ''))
      and f.is_gerente = true and f.ativo = true
$$;

revoke all on function public.p7vision_empresas_do_admin() from public;
grant execute on function public.p7vision_empresas_do_admin() to anon, authenticated;

create or replace function public.p7vision_admin_empresa()
returns uuid
language sql stable security definer set search_path = public
as $$
  select e from public.p7vision_empresas_do_admin() e order by e limit 1
$$;

revoke all on function public.p7vision_admin_empresa() from public;
grant execute on function public.p7vision_admin_empresa() to anon, authenticated;

-- Empresas com lista explícita de apps passam a ver o P7Vision na loja.
-- apps_liberados IS NULL = todos os apps visíveis (não precisa de backfill).
update public.config_admin
   set apps_liberados = coalesce(apps_liberados, '[]'::jsonb) || '"p7vision"'::jsonb
 where id = 1
   and apps_liberados is not null
   and jsonb_typeof(apps_liberados) = 'array'
   and not (apps_liberados ? 'p7vision');
