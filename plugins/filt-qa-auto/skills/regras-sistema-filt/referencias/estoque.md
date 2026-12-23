# Estoque: inventário e transferência entre locais

## Contagem de Inventário (`/fiscal/inventario`, form `/fiscal/inventario/form?id=N`)
- Item em inventário aberto não entra em outro ("já consta em uma contagem de inventário aberta"). Inventário fechado não tem ⋮ › Excluir e o Salvar fica desabilitado.
- Item com lote só é contado pela janela Seleção de Lotes (campo da linha bloqueado) ou pela sub-grade expandida.
- Fechar em homologação autoriza a nota na hora (status 100). Item com custo 0 gera nota de total 0 sem NF-e e o inventário fica aberto com "Notas de ajuste registradas. Aguardando autorização..."; Fechar de novo mostra "...reenviadas para transmissão...".

## Transferência entre Locais de Estoque (`/fiscal/transferencia-locais-estoque/form`)
- Natureza de operação (`#naturezaOperacaoFilial`, tipo TES, só interna da filial de origem) é obrigatória; o Adicionar (`#addItem`) só habilita com ela e os dois locais.
- Locais imobilizados e destino de outra filial não aparecem; origem = destino é barrado.
- Data é p-calendar `#dataLancamento`: só aceita escolha pelo calendário (digitar é ignorado).
- Sem saldo na data do lançamento: 400 "Não foi encontrado saldo no estoque de origem para o item ...". Sucesso grava `TRANSFERENCIA_LOCAL_ESTOQUE` (+ `_ITEM`) e notifica ENTRADA_ESTOQUE.
