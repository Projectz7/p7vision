-- P7Vision — leitura única e somente leitura das tabelas já existentes do P7Store.
-- Nenhuma tabela/coluna nova. Security definer com checagem explícita de acesso:
--   dono/gerente -> p7vision_empresas_do_admin() (sessão Supabase via SSO)
--   funcionário  -> header x-empresa-token + perfil_apps (perfil gerenciado na P7Store)

create or replace function public.p7vision_carregar(p_empresa uuid default null)
returns jsonb
language plpgsql stable security definer set search_path = public
as $function$
declare
  v_empresa uuid;
  v_token text;
  v_func_id uuid;
begin
  if exists (select 1 from public.p7vision_empresas_do_admin() e
             where p_empresa is null or e = p_empresa) then
    select e into v_empresa from public.p7vision_empresas_do_admin() e order by e limit 1;
  else
    begin
      v_token := current_setting('request.headers', true)::json ->> 'x-empresa-token';
    exception when others then
      v_token := null;
    end;
    if v_token is null or v_token = '' then
      raise exception 'SEM_ACESSO';
    end if;

    select fat.funcionario_id into v_func_id
      from public.funcionario_app_tokens fat
      where fat.token = v_token and fat.app_id = 'p7vision'
      limit 1;

    if v_func_id is null then
      raise exception 'SEM_ACESSO';
    end if;

    select f.empresa_id into v_empresa
      from public.funcionarios f
      where f.id = v_func_id and f.ativo = true
      limit 1;

    if v_empresa is null then
      raise exception 'ACESSO_DESATIVADO';
    end if;

    if not exists (
      select 1 from public.funcionarios f
      where f.id = v_func_id
        and (f.perfil_id is null or exists (
          select 1 from public.perfil_apps pa
          where pa.perfil_id = f.perfil_id and pa.app_id = 'p7vision'
        ))
    ) then
      raise exception 'SEM_PERMISSAO';
    end if;
  end if;

  if p_empresa is not null and p_empresa <> v_empresa then
    raise exception 'SEM_PERMISSAO';
  end if;

  return jsonb_build_object(
    'empresa', (
      select row_to_json(e) from (
        select id::text as id,
               coalesce(nome, '') as nome,
               coalesce(subtitle, '') as subtitle,
               logo_url
          from public.empresa where id = v_empresa
      ) e
    ),
    'obras', coalesce((
      select jsonb_agg(row_to_json(o) order by o.created_at desc) from (
        select id::text as id,
               coalesce(titulo, '') as titulo,
               coalesce(cliente, '') as cliente,
               coalesce(cliente_id::text, '') as cliente_id,
               coalesce(endereco, '') as endereco,
               coalesce(status, '') as status,
               data_inicio,
               data_previsao_fim,
               coalesce(valor_total_previsto, 0) as valor,
               coalesce(responsavel, '') as responsavel,
               created_at
          from public.obras where empresa_id = v_empresa
      ) o
    ), '[]'::jsonb),
    'pedidos', coalesce((
      select jsonb_agg(row_to_json(p) order by p.created_at desc) from (
        select id::text as id,
               coalesce(numero_pedido, '') as numero,
               coalesce(obra_id::text, '') as obra_id,
               coalesce(cliente, '') as cliente,
               coalesce(status, '') as status,
               data_pedido,
               data_previsao_entrega,
               data_entrega_real,
               coalesce(valor_total, 0) as valor,
               created_at
          from public.pedidos_producao where empresa_id = v_empresa
      ) p
    ), '[]'::jsonb),
    'clientes', coalesce((
      select jsonb_agg(row_to_json(c) order by c.nome) from (
        select id::text as id,
               coalesce(nome, '') as nome,
               coalesce(telefone, '') as telefone,
               coalesce(email, '') as email,
               coalesce(empresa, '') as empresa,
               coalesce(endereco, '') as endereco,
               coalesce(cidade, '') as cidade,
               coalesce(estado, '') as estado,
               coalesce(cep, '') as cep,
               created_at
          from public.clientes where empresa_id = v_empresa
      ) c
    ), '[]'::jsonb)
  );
end;
$function$;

revoke all on function public.p7vision_carregar(uuid) from public;
grant execute on function public.p7vision_carregar(uuid) to anon, authenticated;
