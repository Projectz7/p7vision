-- ============================================================
-- P7Vision — Visão Executiva (somente leitura).
-- Agrega dados de todo o ecossistema no mesmo banco do P7Store:
-- DiGest (caixa/obras/estoque), PlanSeven (tarefas) e P7Mercatto
-- (vendas/fornecedores). Nenhuma tabela/coluna nova.
-- ============================================================

CREATE OR REPLACE FUNCTION public.p7vision_executivo(p_empresa uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $fn$
DECLARE
  v_empresa uuid;
  v_token text;
  v_func_id uuid;
  v_receita numeric := 0;
  v_mao_obra numeric := 0;
  v_material numeric := 0;
  v_desp_adm numeric := 0;
  v_impostos numeric := 0;
  v_resultado numeric := 0;
  v_margem numeric := 0;
  v_fluxo jsonb := '[]'::jsonb;
  v_pipeline jsonb := '[]'::jsonb;
  v_top_clientes jsonb := '[]'::jsonb;
  v_recebido_clientes jsonb := '[]'::jsonb;
  v_formas jsonb := '[]'::jsonb;
  v_alertas jsonb := '[]'::jsonb;
  v_obras_ativas int := 0;
  v_pedidos_abertos int := 0;
  v_tarefas record;
  v_cobranca numeric := 0;
  v_fat_vendas numeric := 0;
  v_qtd_vendas int := 0;
  v_lucro_vendas numeric := 0;
  v_ticket numeric := 0;
  v_estoque_baixo int := 0;
  v_valor_estoque numeric := 0;
  v_compras numeric := 0;
  v_fornecedores int := 0;
BEGIN
  -- Autorização: dono/gerente por SSO ou funcionário por token do app.
  IF EXISTS (SELECT 1 FROM public.p7vision_empresas_do_admin() e
             WHERE p_empresa IS NULL OR e = p_empresa) THEN
    SELECT e INTO v_empresa FROM public.p7vision_empresas_do_admin() e ORDER BY e LIMIT 1;
  ELSE
    BEGIN
      v_token := current_setting('request.headers', true)::json ->> 'x-empresa-token';
    EXCEPTION WHEN OTHERS THEN
      v_token := NULL;
    END;
    IF v_token IS NULL OR v_token = '' THEN RAISE EXCEPTION 'SEM_ACESSO'; END IF;

    SELECT fat.funcionario_id INTO v_func_id
      FROM public.funcionario_app_tokens fat
     WHERE fat.token = v_token AND fat.app_id = 'p7vision' LIMIT 1;
    IF v_func_id IS NULL THEN RAISE EXCEPTION 'SEM_ACESSO'; END IF;

    SELECT f.empresa_id INTO v_empresa FROM public.funcionarios f
     WHERE f.id = v_func_id AND f.ativo = true LIMIT 1;
    IF v_empresa IS NULL THEN RAISE EXCEPTION 'ACESSO_DESATIVADO'; END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.funcionarios f
       WHERE f.id = v_func_id
         AND (f.perfil_id IS NULL OR EXISTS (
           SELECT 1 FROM public.perfil_apps pa
            WHERE pa.perfil_id = f.perfil_id AND pa.app_id = 'p7vision'
         ))
    ) THEN RAISE EXCEPTION 'SEM_PERMISSAO'; END IF;
  END IF;
  IF p_empresa IS NOT NULL AND p_empresa <> v_empresa THEN RAISE EXCEPTION 'SEM_PERMISSAO'; END IF;

  -- DRE simplificada (espelha a lógica do DiGest, sem bpo_only).
  SELECT COALESCE(SUM(valor), 0) INTO v_receita FROM public.lancamentos_caixa
   WHERE empresa_id = v_empresa AND categoria = 'Prestação de Serviço'
     AND valor > 0 AND COALESCE(bpo_only, false) = false;

  SELECT COALESCE(SUM(ABS(valor)), 0) INTO v_mao_obra FROM public.lancamentos_caixa
   WHERE empresa_id = v_empresa AND categoria = 'Mão de Obra' AND obra_id IS NOT NULL
     AND COALESCE(bpo_only, false) = false;

  SELECT COALESCE(SUM(COALESCE(custo_total, 0)), 0) INTO v_material
    FROM public.saidas_estoque
   WHERE empresa_id = v_empresa AND COALESCE(cancelado, false) = false
     AND COALESCE(tipo_saida, '') NOT IN ('venda', 'ajuste');

  SELECT COALESCE(SUM(ABS(valor)), 0) INTO v_desp_adm FROM public.lancamentos_caixa
   WHERE empresa_id = v_empresa AND categoria = 'Despesas da Empresa'
     AND obra_id IS NULL AND COALESCE(bpo_only, false) = false;

  SELECT COALESCE(SUM(ABS(valor)), 0) INTO v_impostos FROM public.lancamentos_caixa
   WHERE empresa_id = v_empresa AND categoria IN ('Imposto', 'Impostos') AND valor < 0;

  v_resultado := v_receita - v_mao_obra - v_material - v_desp_adm - v_impostos;
  v_margem := CASE WHEN v_receita > 0 THEN ROUND((v_resultado / v_receita) * 100, 1) ELSE 0 END;

  -- Fluxo de caixa dos últimos 6 meses.
  SELECT COALESCE(jsonb_agg(row_to_json(x) ORDER BY x.mes), '[]'::jsonb) INTO v_fluxo FROM (
    SELECT to_char(date_trunc('month', COALESCE(data, created_at::date)), 'YYYY-MM') AS mes,
           COALESCE(SUM(CASE WHEN valor > 0 THEN valor ELSE 0 END), 0) AS entradas,
           COALESCE(SUM(CASE WHEN valor < 0 THEN ABS(valor) ELSE 0 END), 0) AS saidas,
           COALESCE(SUM(valor), 0) AS saldo
      FROM public.lancamentos_caixa
     WHERE empresa_id = v_empresa AND COALESCE(bpo_only, false) = false
       AND COALESCE(data, created_at::date) >= (date_trunc('month', CURRENT_DATE) - INTERVAL '5 months')::date
     GROUP BY 1
  ) x;

  -- Pipeline de obras por etapa.
  SELECT COALESCE(jsonb_agg(row_to_json(x) ORDER BY x.status), '[]'::jsonb) INTO v_pipeline FROM (
    SELECT COALESCE(status, 'Sem status') AS status,
           COUNT(*)::int AS total,
           COALESCE(SUM(COALESCE(valor_total_previsto, 0)), 0) AS valor
      FROM public.obras WHERE empresa_id = v_empresa GROUP BY 1
  ) x;

  -- Clientes com maior valor de contrato.
  SELECT COALESCE(jsonb_agg(row_to_json(x) ORDER BY x.valor_contrato DESC), '[]'::jsonb) INTO v_top_clientes FROM (
    SELECT COALESCE(NULLIF(TRIM(cliente), ''), 'Não informado') AS cliente,
           COUNT(*)::int AS obras,
           COALESCE(SUM(COALESCE(valor_total_previsto, 0)), 0) AS valor_contrato,
           COALESCE(SUM(CASE WHEN status = '9-COBRANÇA' THEN COALESCE(valor_total_previsto, 0) ELSE 0 END), 0) AS a_cobrar
      FROM public.obras WHERE empresa_id = v_empresa GROUP BY 1
     ORDER BY SUM(COALESCE(valor_total_previsto, 0)) DESC LIMIT 10
  ) x;

  -- Clientes que mais pagaram (serviços).
  SELECT COALESCE(jsonb_agg(row_to_json(x) ORDER BY x.recebido DESC), '[]'::jsonb) INTO v_recebido_clientes FROM (
    SELECT COALESCE(NULLIF(TRIM(o.cliente), ''), 'Não informado') AS cliente,
           COALESCE(SUM(l.valor), 0) AS recebido,
           COUNT(*)::int AS lancamentos
      FROM public.lancamentos_caixa l JOIN public.obras o ON o.id = l.obra_id
     WHERE l.empresa_id = v_empresa AND l.categoria = 'Prestação de Serviço'
       AND l.valor > 0 AND COALESCE(l.bpo_only, false) = false
     GROUP BY 1 ORDER BY SUM(l.valor) DESC LIMIT 10
  ) x;

  -- Operação: obras, pedidos, tarefas e cobrança.
  SELECT COUNT(*)::int INTO v_obras_ativas FROM public.obras
   WHERE empresa_id = v_empresa
     AND COALESCE(status, '') NOT IN ('7-Concluído', 'Cancelado');

  SELECT COUNT(*)::int INTO v_pedidos_abertos FROM public.pedidos_producao
   WHERE empresa_id = v_empresa
     AND COALESCE(status::text, '') NOT IN ('Concluído', 'Instalado', 'Entregue', 'Cancelado');

  SELECT COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE data_fim::date < CURRENT_DATE
           AND COALESCE(LOWER(status), '') NOT IN ('concluido', 'concluida', 'done', 'cancelado'))::int AS atrasadas,
         COALESCE(ROUND(AVG(COALESCE(progresso, 0))), 0)::numeric AS progresso_medio
    INTO v_tarefas
    FROM public.plano_tarefas
   WHERE empresa_id = v_empresa AND deleted_at IS NULL;

  SELECT COALESCE(SUM(COALESCE(valor_total_previsto, 0)), 0) INTO v_cobranca
    FROM public.obras WHERE empresa_id = v_empresa AND status = '9-COBRANÇA';

  -- P7Mercatto: vendas, margem, estoque e compras.
  SELECT COALESCE(SUM(total), 0), COUNT(*)::int,
         COALESCE(SUM(GREATEST(total - COALESCE(custo_total, 0), 0)), 0)
    INTO v_fat_vendas, v_qtd_vendas, v_lucro_vendas
    FROM public.pdv_vendas
   WHERE empresa_id = v_empresa AND COALESCE(status, '') <> 'cancelada';
  v_ticket := CASE WHEN v_qtd_vendas > 0 THEN ROUND(v_fat_vendas / v_qtd_vendas, 2) ELSE 0 END;

  SELECT COALESCE(jsonb_agg(row_to_json(x) ORDER BY x.total DESC), '[]'::jsonb) INTO v_formas FROM (
    SELECT COALESCE(NULLIF(forma_pagamento, ''), 'Não informado') AS forma,
           COALESCE(SUM(total), 0) AS total, COUNT(*)::int AS vendas
      FROM public.pdv_vendas
     WHERE empresa_id = v_empresa AND COALESCE(status, '') <> 'cancelada'
     GROUP BY 1 ORDER BY SUM(total) DESC
  ) x;

  SELECT COUNT(*)::int, COALESCE(SUM(COALESCE(quantidade_sistema, 0) * COALESCE(custo_medio, 0)), 0)
    INTO v_estoque_baixo, v_valor_estoque
    FROM public.skus_estoque
   WHERE empresa_id = v_empresa AND COALESCE(ativo, true) = true
     AND COALESCE(quantidade_sistema, 0) <= COALESCE(estoque_minimo, 0);
  -- Valor total do estoque (separado dos itens baixos).
  SELECT COALESCE(SUM(COALESCE(quantidade_sistema, 0) * COALESCE(custo_medio, 0)), 0) INTO v_valor_estoque
    FROM public.skus_estoque WHERE empresa_id = v_empresa AND COALESCE(ativo, true) = true;

  SELECT COALESCE(SUM(COALESCE(custo_total, 0)), 0) INTO v_compras
    FROM public.entradas_estoque WHERE empresa_id = v_empresa AND COALESCE(cancelado, false) = false;
  SELECT COUNT(*)::int INTO v_fornecedores
    FROM public.p7mercatto_fornecedores WHERE empresa_id = v_empresa AND ativo = true;

  -- Alertas priorizados para decisão.
  WITH avisos AS (
    SELECT 'obra_atrasada'::text AS tipo,
           ('Obra atrasada: ' || COALESCE(titulo, 'Obra')) AS titulo,
           (COALESCE(cliente, 'Cliente não informado') || ' · prazo ' || COALESCE(data_previsao_fim::text, '—')) AS detalhe,
           COALESCE(valor_total_previsto, 0) AS valor, 1::int AS prioridade
      FROM public.obras
     WHERE empresa_id = v_empresa AND data_previsao_fim < CURRENT_DATE
       AND COALESCE(status, '') NOT IN ('7-Concluído', 'Cancelado')
    UNION ALL
    SELECT 'cobranca', ('Cobrança pendente: ' || COALESCE(titulo, 'Obra')),
           COALESCE(cliente, 'Cliente não informado'), COALESCE(valor_total_previsto, 0), 2
      FROM public.obras WHERE empresa_id = v_empresa AND status = '9-COBRANÇA'
    UNION ALL
    SELECT 'pedido_atrasado', ('Pedido atrasado: ' || COALESCE(codigo, SUBSTRING(id::text, 1, 8))),
           COALESCE(descricao, 'Sem descrição'), 0, 3
      FROM public.pedidos_producao
     WHERE empresa_id = v_empresa AND data_entrega < CURRENT_DATE
       AND COALESCE(status::text, '') NOT IN ('Concluído', 'Instalado', 'Entregue', 'Cancelado')
    UNION ALL
    SELECT 'tarefa_atrasada', ('Tarefa atrasada: ' || COALESCE(titulo, 'Tarefa')),
           COALESCE(responsavel_id::text, 'Sem responsável'), 0, 4
      FROM public.plano_tarefas
     WHERE empresa_id = v_empresa AND deleted_at IS NULL AND data_fim::date < CURRENT_DATE
       AND COALESCE(LOWER(status), '') NOT IN ('concluido', 'concluida', 'done', 'cancelado')
    UNION ALL
    SELECT 'estoque_baixo', ('Estoque baixo: ' || COALESCE(nome, 'Produto')),
           ('Saldo ' || COALESCE(quantidade_sistema::text, '0') || ' / mín. ' || COALESCE(estoque_minimo::text, '0')), 0, 5
      FROM public.skus_estoque
     WHERE empresa_id = v_empresa AND COALESCE(ativo, true) = true
       AND COALESCE(quantidade_sistema, 0) <= COALESCE(estoque_minimo, 0)
  )
  SELECT COALESCE(jsonb_agg(row_to_json(x) ORDER BY x.prioridade, x.valor DESC), '[]'::jsonb)
    INTO v_alertas FROM (SELECT * FROM avisos LIMIT 25) x;

  RETURN jsonb_build_object(
    'empresa', (
      SELECT row_to_json(e) FROM (
        SELECT id::text AS id, COALESCE(nome, '') AS nome,
               COALESCE(subtitle, '') AS subtitle FROM public.empresa WHERE id = v_empresa
      ) e
    ),
    'gerado_em', now(),
    'financeiro', jsonb_build_object(
      'receita_bruta', v_receita,
      'custo_servicos', v_mao_obra + v_material,
      'mao_obra', v_mao_obra,
      'material', v_material,
      'despesas', v_desp_adm + v_impostos,
      'resultado', v_resultado,
      'margem', v_margem
    ),
    'fluxo_mensal', v_fluxo,
    'pipeline', v_pipeline,
    'top_clientes', v_top_clientes,
    'recebido_clientes', v_recebido_clientes,
    'operacao', jsonb_build_object(
      'obras_ativas', v_obras_ativas,
      'pedidos_abertos', v_pedidos_abertos,
      'tarefas_total', v_tarefas.total,
      'tarefas_atrasadas', v_tarefas.atrasadas,
      'progresso_medio', v_tarefas.progresso_medio,
      'a_cobrar', v_cobranca
    ),
    'mercatto', jsonb_build_object(
      'faturamento', v_fat_vendas,
      'vendas', v_qtd_vendas,
      'lucro', v_lucro_vendas,
      'ticket', v_ticket,
      'estoque_baixo', v_estoque_baixo,
      'valor_estoque', v_valor_estoque,
      'compras', v_compras,
      'fornecedores', v_fornecedores
    ),
    'vendas_por_forma', v_formas,
    'alertas', v_alertas
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.p7vision_executivo(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.p7vision_executivo(uuid) TO anon, authenticated;
