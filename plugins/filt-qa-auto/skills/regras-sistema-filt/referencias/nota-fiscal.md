No banco de cada cliente (schema `CLIENTE_<codigo>`), a tabela **`NOTA_FISCAL`** tem a coluna **`ENTRADA_SAIDA`** (`varchar(1)`) que identifica se a nota é de entrada (`'E'`) ou saída (`'S'`), de acordo com a natureza de operação (`ID_NATUREZA_OPERACAO_FILIAL` → `NATUREZA_OPERACAO_FILIAL`). Colunas relacionadas na mesma tabela: `DATA_ENTRADA_SAIDA` e `HORA_ENTRADA_SAIDA`. Confirmado em `CLIENTE_<id>`: valores existentes só `'E'` e `'S'`.

Ver `ref_database_connection.md` para acesso ao MySQL de homologação.

## Complementar, devolução e exportação
- Complementar: natureza → Documentos Referenciados → Itens. No complemento de valor a quantidade vem 0, é inteira e o unitário recalcula mantendo o total; complemento de imposto tem grade de leitura e passo "Impostos". Origem copiada de backup é rejeitada (267): emitir a origem no próprio ambiente antes.
- Devolução de venda por nota de entrada copia o desconto unitário da venda.
- ⋮ da nota autorizada: "Exportar XML" e "Imprimir" (DANFE em nova aba).
- Importação XML: com informações idênticas no Relacionamento CFOP, a Operação Fiscal não é preenchida e a nota fica inelegível para a entrada simplificada.

## CT-e
- Regra: CT-e de entrada com Entrada/Saída, depois de salvo o campo fica bloqueado.
- CT-e de saída: o Item Predominante vem com um espaço no início e a SEFAZ rejeita (`proPred`); remover o espaço.

## NFS-e
- Salvar a nota de serviço já transmite. "Código de tributação nacional" é obrigatório.
- Modelo RPS com 990301/990303/990305 abre os blocos de imóvel, operação imobiliária e ajustes IBS/CBS; CIB com 8 caracteres; para 99.03, NBS 1.1002.10.00 ou 1.1002.20.00.
- Card Acerto Financeiro só aparece após o primeiro item.
- A classificação IBS/CBS vem do item (aba IBS CBS) e depende do CST.
- Cancelar: Motivo e Justificativa (15–100 caracteres); com duplicata baixada é preciso estornar antes.
- "Pendente de envio" mostra "Transmitir NFS-E". E0084/E0039 são configuração do emitente.
