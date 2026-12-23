# Cadastros diversos

## Natureza de Operação (`/fiscal/natureza-operacao`, Cadastros › Operações)
- Form `/fiscal/natureza-operacao/form?id=<ID_NATUREZA_OPERACAO_FILIAL>` — o id **não** é o código (ex.: código 76 = id 581 na filial 6). Abrir pela listagem, que só carrega depois de filtrar (`#filtro-descricao`, `data-title=Filtrar`; `POST /api/fiscal/natureza-operacao-filial/getResultList`).
- Tipo de documento: `p-selectbutton#tipoDocumento` (Documento Fiscal, CT-e, Pedido, Compra, Lançamento Financeiro, Ajuste Local Estoque, Romaneio de Produtor Rural); cada tipo troca o form e limpa o Tipo de operação. Documento Fiscal: `p-autocomplete#tipoOperacao` (seta mostra só 20); Pedido busca só pela descrição; Ajuste Local Estoque fixo em TES.

## Parâmetro de Preço (`/precificacao/parametro-preco`)
- API `POST /api/fiscal/parametro-preco`, `GET .../page`, `GET .../<id>`.
- `input#descricao`; `p-autocomplete#tabelasPreco` (múltiplo; tabela já ligada a outro parâmetro não aparece); `p-dropdown#baseParaVariacao` (Data Base / Número de Dias / Projeção / Margem Aplicada); `p-dropdown#baseParaVariacaoCusto` (Projetado / Última Compra); `p-autocomplete#naturezaOperacaoCompra` (só NOTA_FISCAL de entrada da filial); `p-calendar#dataBase`; `#acrescimo #desconto #acrescimoCusto #descontoCusto`; radio Comercial/Racional; `#variacaoPor`, `#aplicarEm`.
- Amarração: Margem Aplicada ↔ Última Compra e Projeção ↔ Projetado (custo trava); Data Base/Número de Dias deixam o custo "Selecione".
- Banco: PARAMETRO_VENDA, PARAMETRO_VENDA_REGRA, PARAMETRO_VENDA_TABELA_PRECO; margens em ITEM_FILIAL / GRUPO_ITEM_DETALHE_FILIAL / CONFIGURACAO_FILIAL.VALOR_MARGEM_ESPERADA.

## Pessoa e Gestão de Clientes
- Cadastro `/fiscal/pessoa/form?id=<id>`: "Área da propriedade (ha)" `#areaAplicacao` (máscara em centavos) → `PESSOA_COMPLEMENTO.AREA_PROPRIEDADE`. Produção: `PESSOA_PRODUCAO` (AREA_CULTIVADA, TIPO_PRODUTIVIDADE SC_HA/TON_HA, VALOR_PESO, VALOR_ESTIMANDO_PRODUCAO).
- Endereço não tem "Inativo" (só o complemento, no ⋮ do card). Indicador "Isento" grava IE = "ISENTO"; IE vazia = "Não Contribuinte". CEP 89460044 preenche Canoinhas/SC (89460000 não preenche a cidade).
- Anexos de Pessoa vão para S3 com URL pública (`/PESSOA/<id>/<arquivo>`).
- Gestão de Clientes `/fiscal/pessoa/gestao`: busca `input[placeholder*="Pesquisar por"]`; abas Resumo, Dados Financeiros, Dados Comerciais, Saldo do Produtor. Dados Comerciais (`GET /api/fiscal/pessoa/pessoa-potencial/<id>`): cultivo = área cultivada ÷ área × 100 (área 0/NULL → 0); produtividade = VALOR_PESO × área cultivada; insumos = valor estimado × área cultivada.

## Cultivar (`/fiscal/cultivar`)
- Listagem: Código, Descrição, Cultura, Ações (só lixeira); clicar na linha abre `/fiscal/cultivar/form?id=<id>`.
- Filtro: `#filtro-id` (só números, começo do código), `#filtro-descricao` (máx. 50, contém, sem diferenciar maiúsculas), `.p-sidebar input#reagCulturaPlantio`. Enter não filtra; usar o botão Filtrar.
- API `POST /api/fiscal/cultivar/page` `{id, query, idReagCulturaPlantio}`; criar `POST /api/fiscal/cultivar`; culturas `GET /api/reag/reag-cultura-plantio/complete?query=`.
- Filtro de código com número acima do Long (20 dígitos) → 400 com toast técnico do Java (também em Item e produção).

## Item — tipos e serviço
- `ID_TIPO_ITEM` 9 = Ativo Imobilizado (SPED 08), 10 = Serviços (09). `ITEM_FILIAL.INATIVO_PARA`: N Selecione, E Entrada, S Saída, D Devoluções, A Ambos, T Todos.
- Item do tipo Serviços: Tipo, Gênero, PIS/COFINS, ISS, GRUPO SERVIÇOS, aba IBS CBS; em algumas filiais também Código do serviço, Retidos e Natureza de Rendimento Sped Reinf (aba GERAL da Tributação — clicar pelo texto da aba).
- Campo Marca `#itemMarca` (esperar a tela carregar antes de clicar).
- Item aberto em nova aba ("Acessar cadastro do item"): o loader (`img.loader`) pode prender ao rolar; trazer a aba para frente e recarregar.
- Autocompletes de item: `complete-by-tipo-item` (serviços, filial logada), `complete-excluding-servico?excluirImobilizado=true` (insumos; busca por código exata).

## Etiquetas — complemento
- Busca do campo Configuração da etiqueta aceita ID e descrição; opções "<id> | <descrição>" — "PADRÃO" casa com várias, filtrar pelo ID.
- Apagar o texto do campo Configuração desmarca o modelo na hora (coluna Lote e pré-visualização somem); para trocar sem esse efeito, usar a seta.
- `POST .../imprimir` devolve o ID_JOB; `IMPRESSAO_JOB.SITUACAO` vira IMPRESSO em segundos (SPOOLER com Integrador ligado). Impressora TCP inexistente → 400 "ImpressoraFiscalClient#imprimirEtiqueta(...) failed and no fallback available." sem job.
- Largura do SVG na pré-visualização (2 px por módulo): EAN-8 134 px, EAN-13 214 px, ITF-14 270 px; CODE 128 varia.

## Item novo e sugestão de item
- Ao digitar a descrição (`#descricao` + Tab) abre "Validação Descrição" (Cancelar/Utilizar), que compara por palavras e lista também itens da própria filial. Utilizar leva tipo, unidade, origem, NCM e tributações; Família e Locais de estoque ficam vazios; códigos de barras **não** são copiados.
- Sugestão de item não compartilhado pode ser usada várias vezes na mesma filial, gerando `ID_ITEM`/`ID_ITEM_FILIAL` novos; item compartilhado é recusado por duplicidade.
- Cópia de semente/combustível pela sugestão não traz todos os dados (embalagem da semente, Produto ANP): já ocorre em produção, não é bug.
- Depois de Salvar aparece "Adicionar item à tabela de preço"; a URL do form novo não ganha `?id=`. A tela não mostra ID_ITEM/ID_ITEM_FILIAL (padrão).
- Tributação fica em `ITEM.ID_TRIBUTACAO_ICMS/IPI/PIS_COFINS` (descrição em `TRIBUTACAO`); o input ICMS é duplicado em abas escondidas (usar o visível).
- GTIN repetido na filial: "Código de Barras Gtin <n> já cadastrado no item <desc> nesta filial." Gênero 27 exige Produto ANP.
- Copiar item cria o `ITEM_FILIAL` da outra filial sem local de estoque de entrada/saída: nessa filial o Salvar não dispara nem avisa. Preencher os dois locais antes.
- Item similar: tipo de conversão e fator obrigatórios; o sistema grava também o vínculo inverso (Divisão N ↔ Multiplicação N). `EH_ITEM_SIMILAR` fica 0 mesmo em ordem por similar.

## Tabela de preço e replicação de desconto
- Item › aba DESCONTOS › "Replicar Para Tabelas De Preço": lista as tabelas vigentes em que o item está; "Adicionar Todos" marca todas da empresa, menos as de parâmetro fora da vigência. Com desconto não salvo: "Salve o item antes de replicar.". O tipo de desconto trava no que o item já usa. Tabelas ligadas ao mesmo parâmetro de preço bloqueiam tudo.
- Salvar tabela compartilhada entre filiais pergunta "Deseja replicar as alterações para as demais filiais?". O diálogo Descontos usa `p-dropdown[name="tipoDesconto"]`; o Remover da grade só responde no ícone `app-remover i`.

## Pessoa: listagem
- `/fiscal/pessoa`: `#filtro-fantasia` / `#filtro-nome` (máx. 60), `POST /api/fiscal/pessoa/page`; a grade não permite arrastar colunas. Complemento principal = `PESSOA_COMPLEMENTO.COMPLEMENTO_PRINCIPAL`.
- O form pode abrir com tutorial (introjs) cobrindo os campos; fechar em `.introjs-skipbutton`.
- Autocomplete de Pessoa só lista ativas; com nomes iguais a opção traz o CNPJ colado na frente.

## Pessoa: cadastro novo e complementos
- Obrigatórios além de CPF/Nome: Perfil tributário, E-mail principal, E-mail documento eletrônico e endereço principal (CEP, Logradouro, Número, Bairro, Cidade, Telefone). CEP inexistente limpa o endereço.
- Sair do CPF/CNPJ abre "Consulta CPF/CNPJ - Receita Federal" (`GET /api/viasoft/documento/cnpj|cpf?doc=&uf=`; sem UF não volta IE; cache por documento+UF). A UF informada filtra as IEs; sem IE ativa o complemento não deve ficar "Contribuinte" com IE vazia (regras confirmadas). Na edição o documento fica bloqueado. UF e cidade ficam em `VIASOFT`.
- Complementos: um accordion cada, abas em `p-tabview#dadosAdicionais-<i>`; `#indicadorInscricaoEstadual` (1 Contribuinte, 2 Isento, 3 Produtor Rural, 9 Não Contribuinte); com `#inscricaoProdutor-<i>` preenchida, Funrural é obrigatório.
- Atribuição "Consumidor Final" troca as demais e limpa o CPF; "Transportadora" abre RNTRC obrigatório.
- Listagem só tem Gestão e Remover; inativar é pelo ⋮ do formulário.
- "Campos obrigatórios" = `app-validation-list`; fechar em `.limpar a.pi-times`.
- Fazendas (`/produtor-rural/fazenda/form`): `#Proprietario`, Adicionar Complemento (indicador Produtor Rural), `#nome`, `#areaTotal`.

## Usuários e permissões customizadas
- Novo usuário: CPF + Tab preenche nome e e-mail. Usuário Normal sem grupo não entra; salvar como Administrador apaga os grupos.
- Login de um usuário derruba as outras sessões dele. Gerar AT sobre base existente inativa os outros usuários: abrir e Salvar o usuário libera.
- Permissões Customizadas: Adicionar → Filial → Menu → arrastar a ação para "Tem Acesso"/"Não Tem Acesso" (grava `USUARIO_ACAO` já no Salvar do diálogo).
- Permissões são carregadas ao abrir a página: mudança só vale depois de recarregar. Administrador sempre executa.
- Em Grupo de Usuários, a seção das ações vem recolhida e Incluir liga Visualizar junto. `menu`/`ação` ficam no schema `VIASELL`.

## Outros cadastros
- Centro de Resultado: clicar no detalhe da árvore; Ativo/Inativo por filial (`CENTRO_RESULTADO_DETALHE_FILIAL`), bloqueado em registro padrão ou com saldo.
- Natureza é por filial: para reaproveitar em outra, Novo → tipo e descrição → "Sugestão de Natureza já Cadastrada" → Salvar.
- Alterar preço na Tabela de Preço abre "Replicar alterações". A coluna "Preço tabela" grava `TABELA_PRECO_ITEM_FILIAL.VALOR_VENDA`, que vai para `PEDIDO_ITEM.VALOR_VENDA_TABELA_PRECO` e para a nota.
- Grupo de item: salvar precificação alterada abre "Replicar alterações" e "Filial destino".
- ICMS ST: tributação nova com CST 10; MVA/alíquota no item (aba ICMS ST); exige CEST filtrado pelo NCM. A tributação "Padrão" não é editável. Sem regra para o tipo da natureza, o Adicionar do item fica desabilitado.
- API Pública (`/master/api-publica`): a tela solicita a chave (aprovação externa); ⋮ › Ver Chave mostra uma única vez. No gateway, o corpo é validado antes do tenant.
