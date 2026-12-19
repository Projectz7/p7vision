-- ============================================================
-- P7Vision — painel gerencial SOMENTE LEITURA.
-- Substitui p7vision_carregar para incluir clientes, fornecedores,
-- pedidos de produção, pedidos de serviço, vendas, caixa e obras.
-- Nenhuma escrita: a função é STABLE e SECURITY DEFINER.
-- Mesmo projeto do P7Store; nenhuma tabela/coluna nova.
-- ============================================================

CREATE OR REPLACE FUNCTION public.p7vision_carregar(p_empresa uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  v_empresa uuid;
  v_token text;
  v_func_id uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.p7vision_empresas_do_admin() e
             WHERE p_empresa IS NULL OR e = p_empresa) THEN
    SELECT e INTO v_empresa FROM public.p7vision_empresas_do_admin() e ORDER BY e LIMIT 1;
  ELSE
    BEGIN
      v_token := current_setting('request.headers', true)::json ->> 'x-empresa-token';
    EXCEPTION WHEN OTHERS THEN
      v_token := NULL;
    END;
    IF v_token IS NULL OR v_token = '' THEN
      RAISE EXCEPTION 'SEM_ACESSO';
    END IF;

    SELECT fat.funcionario_id INTO v_func_id
      FROM public.funcionario_app_tokens fat
     WHERE fat.token = v_token AND fat.app_id = 'p7vision'
     LIMIT 1;
    IF v_func_id IS NULL THEN
      RAISE EXCEPTION 'SEM_ACESSO';
    END IF;

    SELECT f.empresa_id INTO v_empresa
      FROM public.funcionarios f
     WHERE f.id = v_func_id AND f.ativo = true
     LIMIT 1;
    IF v_empresa IS NULL THEN
      RAISE EXCEPTION 'ACESSO_DESATIVADO';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.funcionarios f
       WHERE f.id = v_func_id
         AND (f.perfil_id IS NULL OR EXISTS (
           SELECT 1 FROM public.perfil_apps pa
            WHERE pa.perfil_id = f.perfil_id AND pa.app_id = 'p7vision'
         ))
    ) THEN
      RAISE EXCEPTION 'SEM_PERMISSAO';
    END IF;
  END IF;

  IF p_empresa IS NOT NULL AND p_empresa <> v_empresa THEN
    RAISE EXCEPTION 'SEM_PERMISSAO';
  END IF;

  RETURN jsonb_build_object(
    'empresa', (
      SELECT row_to_json(e) FROM (
        SELECT id::text AS id,
               COALESCE(nome, '') AS nome,
               COALESCE(subtitle, '') AS subtitle,
               logo_url
          FROM public.empresa WHERE id = v_empresa
      ) e
    ),
    'obras', COALESCE((
      SELECT jsonb_agg(row_to_json(o) ORDER BY o.created_at DESC) FROM (
        SELECT id::text AS id,
               COALESCE(titulo, '') AS titulo,
               COALESCE(cliente, '') AS cliente,
               COALESCE(cliente_id::text, '') AS cliente_id,
               COALESCE(endereco, '') AS endereco,
               COALESCE(status, '') AS status,
               data_inicio,
               data_previsao_fim,
               COALESCE(valor_total_previsto, 0) AS valor,
               COALESCE(responsavel, '') AS responsavel,
               created_at
          FROM public.obras WHERE empresa_id = v_empresa
      ) o
    ), '[]'::jsonb),
    'pedidos', COALESCE((
      SELECT jsonb_agg(row_to_json(p) ORDER BY p.created_at DESC) FROM (
        SELECT id::text AS id,
               COALESCE(numero_pedido, '') AS numero,
               COALESCE(obra_id::text, '') AS obra_id,
               COALESCE(cliente, '') AS cliente,
               COALESCE(status, '') AS status,
               data_pedido,
               data_previsao_entrega,
               data_entrega_real,
               COALESCE(valor_total, 0) AS valor,
               created_at
          FROM public.pedidos_producao WHERE empresa_id = v_empresa
      ) p
    ), '[]'::jsonb),
    'pedidos_servico', COALESCE((
      SELECT jsonb_agg(row_to_json(p) ORDER BY p.created_at DESC) FROM (
        SELECT id::text AS id,
               COALESCE(titulo, '') AS titulo,
               COALESCE(client_name, '') AS cliente,
               COALESCE(status, '') AS status,
               COALESCE(preco, 0) AS valor,
               data_preferida,
               data_confirmada,
               finalizado_em,
               created_at
          FROM public.pedidos
         WHERE empresa_id = v_empresa AND deleted_at IS NULL
      ) p
    ), '[]'::jsonb),
    'clientes', COALESCE((
      SELECT jsonb_agg(row_to_json(c) ORDER BY c.nome) FROM (
        SELECT id::text AS id,
               COALESCE(nome, '') AS nome,
               COALESCE(telefone, '') AS telefone,
               COALESCE(email, '') AS email,
               COALESCE(empresa, '') AS empresa,
               COALESCE(endereco, '') AS endereco,
               COALESCE(cidade, '') AS cidade,
               COALESCE(estado, '') AS estado,
               COALESCE(cep, '') AS cep,
               created_at
          FROM public.clientes WHERE empresa_id = v_empresa
      ) c
    ), '[]'::jsonb),
    'fornecedores', COALESCE((
      SELECT jsonb_agg(row_to_json(f) ORDER BY f.nome) FROM (
        SELECT id::text AS id,
               COALESCE(nome, '') AS nome,
               COALESCE(cnpj, '') AS cnpj,
               COALESCE(telefone, '') AS telefone,
               COALESCE(email, '') AS email,
               COALESCE(cidade, '') AS cidade,
               COALESCE(ativo, false) AS ativo,
               created_at
          FROM public.p7mercatto_fornecedores
         WHERE empresa_id = v_empresa AND ativo = true
      ) f
    ), '[]'::jsonb),
    'vendas', COALESCE((
      SELECT jsonb_agg(row_to_json(v) ORDER BY v.created_at DESC) FROM (
        SELECT id::text AS id,
               COALESCE(cupom, '') AS cupom,
               COALESCE(cliente_nome, '') AS cliente,
               COALESCE(total, 0) AS total,
               COALESCE(custo_total, 0) AS custo,
               COALESCE(forma_pagamento, '') AS forma_pagamento,
               COALESCE(status, '') AS status,
               created_at
          FROM public.pdv_vendas WHERE empresa_id = v_empresa
      ) v
    ), '[]'::jsonb),
    'lancamentos', COALESCE((
      SELECT jsonb_agg(row_to_json(l) ORDER BY l.created_at DESC) FROM (
        SELECT id::text AS id,
               COALESCE(descricao, '') AS descricao,
               COALESCE(categoria, '') AS categoria,
               COALESCE(valor, 0) AS valor,
               COALESCE(forma_pagamento, COALESCE(meio_transacao, '')) AS forma_pagamento,
               COALESCE(tipo_movimento, '') AS tipo_movimento,
               created_at
          FROM public.lancamentos_caixa WHERE empresa_id = v_empresa
      ) l
    ), '[]'::jsonb),
    'servicos', COALESCE((
      SELECT jsonb_agg(row_to_json(s) ORDER BY s.ordem NULLS LAST, s.nome) FROM (
        SELECT id::text AS id,
               COALESCE(nome, '') AS nome,
               COALESCE(descricao, '') AS descricao,
               COALESCE(preco, 0) AS preco,
               COALESCE(ativo, false) AS ativo
          FROM public.servicos WHERE empresa_id = v_empresa
      ) s
    ), '[]'::jsonb)
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.p7vision_carregar(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.p7vision_carregar(uuid) TO anon, authenticated;
