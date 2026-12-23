# Pesagem de cereais (Processos › Cereais › Pesagem)

## Formulário (`/romaneio/leitura-de-peso/form`)
- Os cards Classificação e Descontos só habilitam depois de Tipo da pesagem e Item. A barra de pesos fixa no rodapé cobre o fim da área rolável: centralizar o card antes de passar o mouse.
- Máscaras: "% Classificação" e "Grau tabela" em centavos (6000 = 60,00); "Quantidade" do Desmembrar é KG inteiro; Peso de origem tem 2 casas; Falling Number só aceita PH inteiro.
- Saída: Peso Total fica bloqueado até preencher a Tara. Tipo produtor rural pede Planejamento safra, Fazenda, Área/Talhão, Cultivar e Local de estoque no lugar de Produtor.
- Salvar completo: tipo que gera nota automática abre a revisão do faturamento ("Gerar Nota Fiscal"); "pergunta antes" abre "Deseja faturar esta pesagem?". Sem Peso total/Tara pede "Confirmar" e grava Pendente. Devolução de depósito exige documento referenciado para faturar.
- Cadastrada aceita editar Produtor, Item, Ticket, Frete, NF do produtor e PH; Faturada bloqueia tudo.
- Links: Item → `/fiscal/item/form?id=<ID_ITEM_FILIAL>`; Complemento → `/fiscal/pessoa/form?id=<ID_PESSOA_PRODUTOR>`; vazio → listagem.
- Menu ⋮ é o botão `#dropdown-help` (itens em `.dropdown-menu.show`): Impressão do romaneio, Faturar pesagem, Cancelar pesagem.
- Pesagem de outro estabelecimento abre pela URL, mas o tipo só se comporta certo no estabelecimento dela.

## Listagem, exclusão e cancelamento
- Funil com `#codigo` e `#numeroPesagem`. Marcar linhas mostra "Faturar Pesagens".
- Excluir só pela lixeira da listagem e só Pendente ou Cancelado (Cadastrada, NF-e não autorizada e Faturada são barradas). Cancelar: ⋮ › Cancelar pesagem › Sim › "Motivo do cancelamento" (`STATUS_LEITURA = CANCELADO`).
- Cancelar a NF-e devolve a pesagem para Cadastrada. Cancelar o romaneio filho (desmembrado) devolve o peso ao original (`ID_LEITURA_PESO_ORIGEM`).
- O PDF do romaneio baixa sozinho ao salvar pesagem completa; pelo ⋮ ou pela listagem baixa sem toast.

## Cadastros e balança
- Tipo de Pesagem (`/romaneio/configuracao/form`): `#tipo`, `#descricao`, `#itemFilial` (obrigatório), `#quantidadeDecimaisPeso`, `#quantidadeDecimaisPh`, `#quantidadeDecimaisPhCorrigido`.
- Tabela de Melhoramento (`/romaneio/tabela-melhoramento/form`): `#phInicial #phFinal #valorMelhoramento`; liga-se pela coluna "Tabela melhoramento" da Tabela de Desconto (`/romaneio/tabela-de-desconto/form?id=N`, 5 linhas por página, agrupa itens do mesmo grau).
- Clicar no campo do peso puxa o valor da balança (`POST /api/romaneio/balanca-rodoviaria/pesagem`). O peso chega pelo WebSocket `/msg/`; sem resposta de status aparece "Pesar manualmente".

## Banco
- `LEITURA_PESO` (+ `_CLASSIFICACAO`, `_DESCONTO`); tipos em `CONFIGURACAO_ROMANEIO_PESAGEM` (+ `_ITEM`, `_CLASSIFICACAO_GRAOS`, `_TIPO_DESCONTO`); auditoria em `LEITURA_PESO_AUD` + `REVINFO`.
