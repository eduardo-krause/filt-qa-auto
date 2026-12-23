No banco de cada cliente (schema `CLIENTE_<codigo>`), a tabela **`NOTA_FISCAL`** tem a coluna **`ENTRADA_SAIDA`** (`varchar(1)`) que identifica se a nota é de entrada (`'E'`) ou saída (`'S'`), de acordo com a natureza de operação (`ID_NATUREZA_OPERACAO_FILIAL` → `NATUREZA_OPERACAO_FILIAL`). Colunas relacionadas na mesma tabela: `DATA_ENTRADA_SAIDA` e `HORA_ENTRADA_SAIDA`. Confirmado em `CLIENTE_<id>`: valores existentes só `'E'` e `'S'`.

Ver `ref_database_connection.md` para acesso ao MySQL de homologação.

## Nota complementar
- Novo → natureza → Documentos Referenciados (Pessoa, Tipo Complemento, Natureza da origem → Pesquisar → marcar a nota → Próximo → Itens → Finalizar).
- Complemento de Valor: a Quantidade vem 0 e editável, com máscara de inteiro (0,5 vira 5; "-" é descartado); o Valor Unitário recalcula mantendo o total. Complemento de Imposto tem grade só de leitura e um 4º passo "Impostos".
- Origem copiada de backup de cliente é rejeitada na Sefaz (267, chave referenciada inexistente): emitir a origem no próprio ambiente antes.

## Saída, devolução e documentos
- Salvar nota própria em homologação já transmite.
- Nota de saída tem só "Desconto Unitário" (`#valorDesconto`), sem percentual; o vendedor vem do cadastro do cliente.
- Devolução de venda por nota de entrada ("DEVOLUÇÃO DE VENDA EMISSÃO PRÓPRIA") abre Documentos Referenciados e copia o desconto unitário da venda.
- Máscaras do item: quantidade com as casas da unidade, valor unitário 5 casas (na entrada de terceiros, conferir antes de digitar).
- ⋮ da nota própria autorizada: "Exportar XML" e "Imprimir" (DANFE em aba blob).
- Movimento de estoque: `ESTOQUE_MOVIMENTO_NOTA_FISCAL_ITEM` → `NOTA_FISCAL_ITEM` (uma linha por tipo de saldo).

## DANFE NFC-e e PDV
- Regra (DANFE NFC-e v6.1): a linha "Qtd total itens" deve aparecer nos totais, mesmo que o protótipo não mostre; o desconto por item é impresso sem sinal negativo.
- Visualizar NFC-e › Imprimir gera PDF como imagem única numa página A4.
- NFC-e sem Reforma = sem linhas em `NOTA_FISCAL_ITEM_IMPOSTO_REFORMA` (`VALOR_TOTAL_CBS = 0` sozinho não prova).
