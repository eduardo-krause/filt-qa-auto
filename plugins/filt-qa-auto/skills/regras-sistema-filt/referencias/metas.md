# Metas: cadastro e painel

## Cadastro de Meta (`/fiscal/meta/form`, Cadastros › Metas › Meta)
- Obrigatórios: Descrição, Operações a Metrificar (tipo + natureza), tipo de Operações a Deduzir, Fórmula (só `TIPO_CALCULO='META'`), Item (Grupo/Marca/Item + valor), Estabelecimento, Responsável por Atingir, Responsável, Visualizador, Data, Data Inicial/Final, Período. Salvar com falta só marca os campos, sem toast.
- Tabelas: `META`, `META_ITEM`, `META_ITEM_TIPO`, `META_ITEM_MARCA`, `META_ITEM_PRODUTO`, `RESPONSAVEL_ATINGIR_META` (+ `_USUARIO`/`_GRUPO_USUARIO`), `VISUALIZADOR_META`, `META_METRICA`.
- Item = Grupo: marcar um grupo que tem filhos grava os filhos em `META_ITEM_TIPO`; sem filho, grava o próprio id.
- Com naturezas de nota e de pedido vinculadas, soma o valor da nota e só o saldo não faturado do pedido (regra confirmada). `PEDIDO_ITEM.QUANTIDADE_SALDO` nulo (sem entrega nem cancelamento) vale a quantidade do item, não zero.

## Painel de Metas (`/fiscal/meta-dashboard`, Painéis de Gestão › Metas)
- Abas Abertas (data final >= hoje) e Fechadas. Só aparecem metas ativas em que o usuário é visualizador (Global, Individual ou Coletiva por grupo em qualquer filial), inclusive para supervisor.
- Lista em `#cards-lateral`; gráficos `#meta-geral`, `#meta-atingida`, `#card-baixo`. Filtro no funil `div.botao-filtro`; usar `.p-sidebar.p-sidebar-active` (o painel existe fora da tela antes de abrir). Busca `POST fiscal/meta/find-metas-dashboard`.
- O ícone de direcionamento abre o cadastro em nova aba (sem permissão do cadastro, /401).
- Autocomplete de grupo por nível devolve 400 quando o texto mistura letras e número com espaço ("CAT 1").
