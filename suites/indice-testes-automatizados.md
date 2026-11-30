# Testes automatizados — índice por tela

Gerado em 27/11/2026, 14:11:42 a partir de `/home/ana_cherobim/.claude/historico-validacoes`.

## Suítes

| Tarefa | Suíte | Casos | Última execução |
|---|---|---|---|
| NMTZ-10435 | Implementar cadastro e configuração de descontos por item | 61 | 2026-11-24 01:37 (front 6170) |
| NMTZ-10999 | Relatório de Clientes com Nome, Endereço e Contato | 27 | 2026-11-13 12:34 (front 5863) |
| NMTZ-11922 | Integração Filt - Shift (Conciliação bancária) | 28 | 2026-11-17 17:05 (front 6011) |
| NMTZ-12072 | Moeda indexadora no relatório Contas a Receber (Contas a Pagar sem alteração) | 32 | 2026-11-27 15:02 (front 6308) |
| NMTZ-12073 | Moeda indexadora no relatório Gestão de Títulos a Receber | 19 | 2026-11-27 17:02 (front 6304) |
| NMTZ-12288 | Relatório de controle de empréstimo/financiamento (Relatórios » Financeiro » Empréstimo) | 25 | 2026-11-17 00:38 (front 5872) |
| NMTZ-12318 | Replicação de desconto entre tabela de preços e filiais | 28 | 2026-11-25 20:32 (front 6254) |
| NMTZ-12454 | Vendas por Representante: desconto das devoluções no CSV com o sinal do item | 10 | 2026-11-18 12:51 (front 6032) |
| NMTZ-12472 | Alterar forma de cadastro pela modal da sugestão de item | 14 | 2026-11-27 11:05 (front 6286) |
| NMTZ-12554 | Corrigir seleção de Notas Fiscais na Devolução de Embalagens de Defensivos | 12 | 2026-11-18 17:55 (front 6053) |
| NMTZ-9487 | Nota fiscal: receituário padrão e equipamento de aplicação só para defensivo que emite receituário | 16 | 2026-11-13 17:03 (front 5800) |

## Baixa de Duplicatas

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12072 | caso-22-banco-moeda-diaria-e-baixas-do-cenario | Conferir no banco as cotações cadastradas, as baixas gravadas e C, H e I quitados (gravados pela tela no preparo do cenário) | — não rodou |

## Carteira de Clientes

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-10999 | 01 | Apresentar o menu Clientes na seção Relatórios com os submenus Clientes e Carteira de clientes | — não rodou |

## Clientes

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-10999 | 01 | Apresentar o menu Clientes na seção Relatórios com os submenus Clientes e Carteira de clientes | — não rodou |
| NMTZ-10999 | 02 | Abrir a tela Clientes com o filtro lateral aberto, empty state e os valores padrão dos filtros | — não rodou |
| NMTZ-10999 | 03 | Manter em cache o último filtro aplicado ao retornar à tela Clientes | — não rodou |
| NMTZ-10999 | 04 | Listar as pessoas conforme a opção selecionada no filtro Inativo | — não rodou |
| NMTZ-10999 | 05 | Desconsiderar os complementos e os endereços inativos da pessoa | — não rodou |
| NMTZ-10999 | 06 | Listar as pessoas conforme a opção selecionada no filtro Tipo de pessoa | — não rodou |
| NMTZ-10999 | 07 | Apresentar o rótulo do documento como CPF ou CNPJ conforme o tipo da pessoa listada | — não rodou |
| NMTZ-10999 | 08 | Listar os endereços conforme a opção selecionada no filtro Endereço | — não rodou |
| NMTZ-10999 | 09 | Listar as pessoas conforme o período informado nos campos de dia/mês de aniversário | — não rodou |
| NMTZ-10999 | 10 | Apresentar e limpar os campos de dia/mês conforme a opção Data aniversário do campo Exibir | — não rodou |
| NMTZ-10999 | 11 | Impedir a filtragem com dia/mês inválido, dia/mês inicial maior que o final ou nenhuma opção do campo Exibir marcada | — não rodou |
| NMTZ-10999 | 12 | Apresentar somente as colunas marcadas no campo Exibir, na tela, no PDF e no xlsx | — não rodou |
| NMTZ-10999 | 13 | Apresentar o Nascimento somente para pessoa física | — não rodou |
| NMTZ-10999 | 14 | Repetir a inscrição estadual e o tipo de pessoa do complemento em cada endereço e apresentar em branco as informações não cadastradas | — não rodou |
| NMTZ-10999 | 15 | Ordenar os clientes conforme a opção do campo Ordenar por, na tela, no PDF e no xlsx | — não rodou |
| NMTZ-10999 | 16 | Apresentar o resultado em accordion por cliente com o layout da tela Clientes | — não rodou |
| NMTZ-10999 | 17 | Baixar o relatório Clientes.pdf com cabeçalho, corpo e rodapé | — não rodou |
| NMTZ-10999 | 18 | Exportar o arquivo Clientes.xlsx no layout do protótipo | — não rodou |
| NMTZ-10999 | 19 | Gerar os downloads com o filtro da última filtragem aplicada | — não rodou |
| NMTZ-10999 | 20 | Listar no relatório a pessoa cadastrada sem a marcação de cliente | — não rodou |
| NMTZ-10999 | 21 | Paginar o PDF sem partir os dados de um cliente entre páginas | — não rodou |
| NMTZ-10999 | 22 | Manter o filtro salvo separado por filial | — não rodou |
| NMTZ-10999 | A1 | Dia/mês inicial igual ao final inclui as duas pontas e o intervalo invertido não lista nada | — não rodou |
| NMTZ-10999 | A2 | Filtros cumulativos: pessoa inativa com Inativo=Desconsidera e com Tipo de pessoa conflitante não lista nada | — não rodou |
| NMTZ-10999 | A3 | Limpar restaura os padrões do filtro | — não rodou |
| NMTZ-10999 | R01 | Apresentar o CPF e o Nascimento da pessoa na cor 3D4E5C conforme o protótipo | — não rodou |
| NMTZ-10999 | R02 | Filtrar por pessoa inativa (IDs 4865 e 4936) no campo Pessoa | ❌ FALHOU |

## Conciliação automática

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-11922 | caso-01-importar-confirmadas-do-periodo-da-janela | Importar as transações confirmadas do período de hoje menos a janela até ontem | — não rodou |
| NMTZ-11922 | caso-02-nao-duplicar-ao-executar-duas-vezes | Executar duas vezes no mesmo dia não duplica linhas do extrato | — não rodou |
| NMTZ-11922 | caso-03-automacao-desligada-nao-busca-extrato | Com "Conciliação bancária" desligada a execução volta vazia e não grava linhas | — não rodou |
| NMTZ-11922 | caso-04-conta-com-nova-autorizacao | Processar as demais contas quando uma conexão exige nova autorização | — não rodou |
| NMTZ-11922 | caso-05-periodo-informado-em-vez-da-janela | Buscar o período informado em vez da janela configurada | — não rodou |
| NMTZ-11922 | caso-05b-periodo-futuro-ou-formato-invalido-recusado | Período com formato inválido é recusado com erro de validação | — não rodou |
| NMTZ-11922 | caso-06-conciliar-por-documento | Conciliar por documento somente com um único lançamento candidato | — não rodou |
| NMTZ-11922 | caso-07-conciliar-sem-documento-por-tipo-valor-data | Conciliar sem documento só com tipo, valor e data exatamente iguais | — não rodou |
| NMTZ-11922 | caso-08-dois-lancamentos-identicos-ficam-pendentes | Manter pendentes os dois lançamentos idênticos candidatos à mesma linha | — não rodou |
| NMTZ-11922 | caso-09-nao-reconciliar-linha-ja-conciliada | Não reconciliar a linha conciliada em execução anterior | — não rodou |
| NMTZ-11922 | caso-12-email-diario | Enviar o e-mail diário com conciliadas, pendentes e avisos por conta | — não rodou |
| NMTZ-11922 | caso-13-conta-com-falha-no-email | Apresentar no e-mail a conta com falha sem impedir as demais | — não rodou |
| NMTZ-11922 | caso-14-gravar-configuracao-sem-devolver-secret | Gravar a configuração sem devolver o client secret para a tela | — não rodou |
| NMTZ-11922 | caso-15-credencial-incompleta-ou-nao-reconhecida | Recusar credencial da Pluggy incompleta ou não reconhecida | — não rodou |
| NMTZ-11922 | caso-16-bloquear-troca-credencial-com-portador-conectado | Bloquear a troca da credencial com portador conectado (parte 1) | — não rodou |
| NMTZ-11922 | caso-17-conectar-conta-pelo-widget | Conectar a conta bancária pela aba Portadores | — não rodou |
| NMTZ-11922 | caso-19-cliente-habilitado-sem-configuracao | Ignorar na rodada o cliente habilitado sem configuração completa | — não rodou |
| NMTZ-11922 | caso-20-aviso-interno-lista-vazia | Avisar a Viasoft quando a lista de clientes habilitados falhar ou voltar vazia | — não rodou |
| NMTZ-11922 | caso-21-portador-sem-descricao-mostra-banco-e-conta | Portador sem descrição mostra banco e conta na aba Portadores | — não rodou |
| NMTZ-11922 | caso-22-conciliar-lancamentos-de-todas-as-filiais-vinculadas | Conciliar os lançamentos de todas as filiais vinculadas ao portador | — não rodou |
| NMTZ-11922 | caso-23-filial-fora-da-automacao-nao-concilia | Não conciliar lançamento de filial fora das filiais configuradas | — não rodou |
| NMTZ-11922 | caso-24-lancamento-baixado | Não conciliar a linha do extrato com lançamento já baixado | — não rodou |
| NMTZ-11922 | crit-4-1-validacoes-da-configuracao | Configuração recusa dias fora de 1 a 90, e-mail inválido e falta de filial | — não rodou |
| NMTZ-11922 | crit-4-1b-dias-acima-de-90 | Dias da janela acima de 90: o campo converte para 90 em vez de recusar | — não rodou |
| NMTZ-11922 | crit-4-6-chave-invalida-e-outro-cliente | API pública recusa chave inválida e o cliente vem da chave, não do cabeçalho | — não rodou |

## Conciliação Bancária

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-11922 | caso-02-nao-duplicar-ao-executar-duas-vezes | Executar duas vezes no mesmo dia não duplica linhas do extrato | — não rodou |
| NMTZ-11922 | caso-07-conciliar-sem-documento-por-tipo-valor-data | Conciliar sem documento só com tipo, valor e data exatamente iguais | — não rodou |
| NMTZ-11922 | caso-10-recusar-ofx-sem-secao-bancaria | Recusar a importação de arquivo OFX sem seção bancária | — não rodou |
| NMTZ-11922 | caso-11-nao-duplicar-ao-reimportar-ofx | Não duplicar linhas ao reimportar o mesmo OFX | — não rodou |

## Conta Bancária/Caixa

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-11922 | caso-18-sem-secao-open-finance-no-cadastro-do-portador | Não exibir a seção Open Finance no cadastro individual do portador | ✅ OK |

## Devolução Embalagens Defensivos

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12554 | caso-01-notas-de-saida-de-qualquer-tipo-aparecem | Caso de Teste 01 - Apresentar para seleção as notas fiscais de saída da pessoa independentemente do tipo de operação | — não rodou |
| NMTZ-12554 | caso-02-saidas-que-nao-sao-entrega-ao-cliente-aparecem | Caso de Teste 02 - Apresentar para seleção as notas fiscais de saída que não representam entrega ao cliente | — não rodou |
| NMTZ-12554 | caso-03-saida-sem-item-defensivo-nao-aparece | Caso de Teste 03 - Não apresentar nota fiscal de saída sem item classificado como Defensivo | — não rodou |
| NMTZ-12554 | caso-04-grade-so-itens-defensivos | Caso de Teste 04 - Apresentar na grade somente os itens defensivos com embalagem pendente da nota selecionada | — não rodou |
| NMTZ-12554 | caso-05-notas-de-entrada-nao-aparecem | Caso de Teste 05 - Não apresentar notas fiscais de entrada com item defensivo | — não rodou |
| NMTZ-12554 | caso-06-nota-digitacao-e-cancelada-nao-aparecem | Caso de Teste 06 - Não apresentar notas fiscais de saída não autorizadas ou canceladas | — não rodou |
| NMTZ-12554 | caso-07-nota-some-quando-nao-ha-embalagem-pendente | Caso de Teste 07 - Apresentar a nota fiscal de saída somente enquanto houver embalagem pendente de devolução | — não rodou |
| NMTZ-12554 | caso-08-devolucao-salva-no-filtro-da-listagem-e-do-relatorio | Caso de Teste 08 - Localizar a nota fiscal de remessa com devolução registrada no filtro Nota fiscal da listagem e do Relatório de Devolução | — não rodou |
| NMTZ-12554 | caso-09-entrega-futura-e-remessa-controle-de-saldo | Caso de Teste 09 - Controlar o saldo de embalagens pendentes por nota fiscal na venda para entrega futura e na remessa correspondente | — não rodou |
| NMTZ-12554 | caso-11-devolucao-a-partir-de-transferencia-saida | Caso de Teste 11 - Registrar a devolução de embalagens a partir de uma nota fiscal de Transferência - Saída | — não rodou |
| NMTZ-12554 | adicionado-01-devolver-mais-que-o-pendente-e-barrado | ADICIONADO - Devolver mais embalagens do que o pendente da nota é barrado antes de gravar | ❌ FALHOU |

## Devoluções Embalagens Defensivos

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12554 | caso-08-devolucao-salva-no-filtro-da-listagem-e-do-relatorio | Caso de Teste 08 - Localizar a nota fiscal de remessa com devolução registrada no filtro Nota fiscal da listagem e do Relatório de Devolução | — não rodou |

## Empréstimo (relatório)

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12288 | CT01 | Rotina Empréstimo entre Adiantamento e Fluxo de Caixa, abre para usuário sem acesso ao processo Empréstimos e fica verde ao reabrir o menu | — não rodou |
| NMTZ-12288 | CT02 | Tela inicial com título Empréstimo, botão de filtro, "Nenhum Registro." e sem impressora nem Expandir/Retrair Todos | — não rodou |
| NMTZ-12288 | CT03 | Painel Filtros com Limpar e Filtrar; Pessoa e Número Documento seguem preenchidos depois de fechar pelo X, fora e Esc | — não rodou |
| NMTZ-12288 | CT04 | Filtrar sem Empresa, Estabelecimento e datas bloqueia com "Campo obrigatório"; datas só numéricas dd/mm/aaaa, calendário em português; final antes da inicial não consulta | — não rodou |
| NMTZ-12288 | CT05 | Empresa e Estabelecimento vêm com a empresa/filial logadas; Adicionar Todos seleciona todos; remover tira só o item removido | — não rodou |
| NMTZ-12288 | CT06 | Período inclui as datas inicial e final e exclui o dia anterior/seguinte; Pessoa, Conta, parte do Número Documento e inexistente | — não rodou |
| NMTZ-12288 | CT07 | Situações: inicia vazio; Aberto, Duplicata(s) Vencida(s), Quitado, Aberto+Quitado e nenhuma | — não rodou |
| NMTZ-12288 | CT08 | Ordenar por: Documento (padrão) 9, 10, A15; Data de Emissão, Pessoa e Vencimento crescentes | — não rodou |
| NMTZ-12288 | CT09 | Limpar volta os campos ao inicial e a tela a "Nenhum Registro." sem impressora nem Expandir/Retrair Todos | — não rodou |
| NMTZ-12288 | CT10 | Último filtro (Pessoa, Número Documento, Ordenar por Pessoa) volta preenchido depois de sair da tela e retornar | — não rodou |
| NMTZ-12288 | CT11 | Uma aba por estabelecimento, cada uma só com os seus empréstimos; a lista do estabelecimento com muitos empréstimos rola no bloco | — não rodou |
| NMTZ-12288 | CT12 | Card fechado com os 8 campos, conta no formato número - banco, tipo Captado/Concedido e Valor e Situação iguais à tela de Empréstimos | — não rodou |
| NMTZ-12288 | CT13 | Cards iniciam fechados; clique expande só o card; botão alterna entre Expandir Todos e Retrair Todos | — não rodou |
| NMTZ-12288 | CT14 | Ficha com Pessoa, Data de Emissão, Prazo 84 meses, Vencimento e Taxa Mensal de Juros (data adaptada: 15/05/2026 → 15/05/2033) | — não rodou |
| NMTZ-12288 | CT15 | Tabela de parcelas: Amortização 333,33/333,33/333,34, Juros 33,33/33,33/33,34, Previsto 366,66/366,66/366,68, Realizado 376,66/0/0, Saldo 0/366,66/366,68 | — não rodou |
| NMTZ-12288 | CT16 | Linha Total (1.000,00 / 100,00 / 1.100,00 / 376,66 / 733,34) igual ao card fechado | — não rodou |
| NMTZ-12288 | CT17 | Depois de estornar a baixa da parcela 1, Realizado 0,00 e Saldo 366,66 (card: Saldo devedor 1.100,00) | — não rodou |
| NMTZ-12288 | CT18 | Total Geral por aba soma só os empréstimos da aba; não muda ao expandir/recolher; recalcula com Situação Quitado | — não rodou |
| NMTZ-12288 | CT19 | Impressora ao lado do filtro com Download em PDF e Download em CSV só quando há resultado | — não rodou |
| NMTZ-12288 | CT20 | PDF da aba aberta (cards recolhidos), na ordem da tela por Data de Emissão; trocar de aba muda o PDF | — não rodou |
| NMTZ-12288 | CT21 | PDF multipágina: cabeçalho só na 1ª página, Total Geral no fim igual ao da aba e rodapé com data/hora, usuário e página | — não rodou |
| NMTZ-12288 | CT22 | CSV da aba aberta com uma linha por parcela (7), na ordem da tela, colunas alinhadas, R$ 1.234,56 e sem a outra aba | — não rodou |
| NMTZ-12288 | CT24 | Empréstimo cancelado aparece com a mesma Situação da tela de Empréstimos e some com a Situação Aberto | — não rodou |
| NMTZ-12288 | CT25 | Realizado = parcela + juros + multa − desconto (370,66), baixas parciais 100+50 = 150,00 sem a estornada de 20,00, Saldo 216,66 | — não rodou |

## Empréstimos

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12288 | CT12 | Card fechado com os 8 campos, conta no formato número - banco, tipo Captado/Concedido e Valor e Situação iguais à tela de Empréstimos | — não rodou |
| NMTZ-12288 | CT23 | Demais rotinas de Relatórios » Financeiro e a tela de Empréstimos (filtrar, ordenar, abrir, salvar, baixar e estornar) seguem funcionando | — não rodou |
| NMTZ-12288 | CT24 | Empréstimo cancelado aparece com a mesma Situação da tela de Empréstimos e some com a Situação Aberto | — não rodou |

## Estorno

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12072 | caso-25a-relatorio-b2-baixa-estornada-desconsiderada | B2 (baixa de 22/10 estornada) com Dólar@02/11: só a baixa de 20/10 aparece, Saldo Indexado 825,00 e Variação +85,00 | — não rodou |
| NMTZ-12073 | CT17 | Título B2 com a 2ª baixa (22/10) estornada, cotação 5,50 | ✅ OK |
| NMTZ-12288 | CT17 | Depois de estornar a baixa da parcela 1, Realizado 0,00 e Saldo 366,66 (card: Saldo devedor 1.100,00) | — não rodou |

## Gestão de Títulos a Receber

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12073 | CT01 | Moeda Indexadora entre Posição retroativa e Situação, sem Real, com Dólar e Libra selecionados ao mesmo tempo como chips | ✅ OK |
| NMTZ-12073 | CT02 | Data de Cotação bloqueada com a data de hoje sem moeda, liberada com Dólar e de volta para hoje depois do Limpar | ✅ OK |
| NMTZ-12073 | CT03 | Data de Cotação de amanhã não é aceita e, vazia, o Filtrar não gera o relatório e marca o campo como obrigatório | ✅ OK |
| NMTZ-12073 | CT04 | Com Dólar só os títulos em Dólar, com Dólar e Libra também o em Libra, e sem moeda todos, inclusive o em Real | ✅ OK |
| NMTZ-12073 | CT05 | Em 25/10/2026 (só Euro com cotação; Dólar tem em 24/10) Libra e Dólar bloqueiam com mensagem única e Euro sozinho gera | ✅ OK |
| NMTZ-12073 | CT06 | Linha da moeda abaixo de cada título com o nome da moeda, £ no título em Libra e Saldo Indexado/Variação na faixa da Pessoa | ✅ OK |
| NMTZ-12073 | CT07 | Título A em aberto (US$ 200, emissão 5,00) com cotações 5,50, 6,00 e 4,50 | ✅ OK |
| NMTZ-12073 | CT08 | Título C quitado em 07/11/2026 (5,30) pela proposta da Baixa: cotação 5,30, saldo indexado 0 e variação +60 | ✅ OK |
| NMTZ-12073 | CT09 | Título B com baixas de US$ 50 em 20/10 (5,20) e 22/10 (4,80) nas cotações 5,50 e 6,00 | ✅ OK |
| NMTZ-12073 | CT10 | Detalhar recebimento marcado mostra as baixas de B com 5,20 e 4,80; desmarcado, uma linha por título e C com 5,30 | ✅ OK |
| NMTZ-12073 | CT11 | Posição retroativa em 21/10/2026 (entre as baixas de B) com cotação 5,50 | ✅ OK |
| NMTZ-12073 | CT12 | Total Geral com Dólar em 11/11/2026 agrupado por Pessoa (A, B, C e o B2 do caso 17) | ✅ OK |
| NMTZ-12073 | CT13 | Total por Moeda com Dólar, Libra e Euro em 11/11/2026: linha do Dólar e da Libra, sem Euro | ✅ OK |
| NMTZ-12073 | CT14 | PDF com Dólar e Libra e Detalhar recebimento marcado | ✅ OK |
| NMTZ-12073 | CT15 | CSV com Dólar e Libra: 6 colunas da moeda no fim de cada linha, com os valores da tela | ✅ OK |
| NMTZ-12073 | CT16 | Sem moeda (Pessoa com Detalhar; Geral sem Detalhar e com Posição retroativa): sem dados de moeda na tela, no PDF e no CSV | ✅ OK |
| NMTZ-12073 | CT17 | Título B2 com a 2ª baixa (22/10) estornada, cotação 5,50 | ✅ OK |
| NMTZ-12073 | CT18 | Cotação do Dólar 5,123456 em 26/10/2026 no título A | ✅ OK |
| NMTZ-12073 | CT19 | Agrupamento Geral com Dólar em 11/11/2026 | ✅ OK |

## Grupo de Usuários

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-9487 | CT06 | Edição de item com defensivo que emite, usuário só com NOTA_FISCAL | — não rodou |

## Item

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-10435 | ct01-aba-descontos-ao-lado-de-custos | Exibir a aba Descontos ao lado da aba Custos | — não rodou |
| NMTZ-10435 | ct02-estado-vazio-nenhum-registro | Exibir "Nenhum Registro" na aba Descontos de item sem regra | — não rodou |
| NMTZ-10435 | ct03-botao-adicionar-na-aba | Disponibilizar o botão Adicionar na aba Descontos | — não rodou |
| NMTZ-10435 | ct04-adicionar-abre-modal-descontos | Abrir a modal Descontos ao acionar Adicionar | — não rodou |
| NMTZ-10435 | ct05-tipo-de-desconto-dropdown-obrigatorio | Tipo de desconto é dropdown obrigatório (Salvar sem escolher é bloqueado) | — não rodou |
| NMTZ-10435 | ct06-opcoes-do-tipo-de-desconto | Opções do Tipo de desconto: múltiplos e quantidade | — não rodou |
| NMTZ-10435 | ct07-botoes-fechar-e-salvar-da-modal | Botões Fechar e Salvar na modal Descontos | — não rodou |
| NMTZ-10435 | ct08-fechar-modal-sem-salvar | Fechar a modal sem aplicar inclusão nem edição | — não rodou |
| NMTZ-10435 | ct09-salvar-regra-fecha-modal-e-grava | Salvar a regra fecha a modal, entra na grade e grava ao salvar o item | — não rodou |
| NMTZ-10435 | ct10-campos-do-desconto-por-multiplos | Campos exibidos ao escolher Desconto por múltiplos | — não rodou |
| NMTZ-10435 | ct11-quantidade-multipla-so-inteiros | Quantidade múltipla aceita só inteiros digitados | — não rodou |
| NMTZ-10435 | ct12-quantidade-multipla-zero-ou-negativa | Bloquear Quantidade múltipla zero ou negativa | — não rodou |
| NMTZ-10435 | ct13-percentual-multiplos-digitacao | % Desconto (múltiplos): só números, até 2 casas, com símbolo % | — não rodou |
| NMTZ-10435 | ct14-percentual-multiplos-limites-5-50-100-0 | Salvar regra por múltiplos com % 5,50, 100 e 0 | — não rodou |
| NMTZ-10435 | ct15-percentual-multiplos-negativo-ou-acima-de-100 | Bloquear % negativo ou acima de 100 (múltiplos) | — não rodou |
| NMTZ-10435 | ct16-tipo-de-aplicacao-retirado | Tipo de aplicação (múltiplos): campo retirado pelo cliente — conferir que não existe | — não rodou |
| NMTZ-10435 | ct17-varias-regras-multiplos-quantidades-diferentes | Várias regras por múltiplos (5, 10 e 20) no mesmo item | — não rodou |
| NMTZ-10435 | ct18-multiplos-quantidade-repetida-independe-do-percentual | Bloquear regra por múltiplos com quantidade já cadastrada, com outro percentual | — não rodou |
| NMTZ-10435 | ct19-mensagem-exata-de-duplicidade-multiplos | Mensagem de duplicidade de quantidade múltipla | — não rodou |
| NMTZ-10435 | ct20-multiplos-campos-obrigatorios-em-branco | Bloquear regra por múltiplos com campos em branco | — não rodou |
| NMTZ-10435 | ct21-grade-multiplos-colunas-e-linha | Grade de múltiplos: colunas e linha | — não rodou |
| NMTZ-10435 | ct22-icones-editar-e-excluir-multiplos | Ícones de lápis e lixeira na regra por múltiplos | — não rodou |
| NMTZ-10435 | ct23-lapis-carrega-valores-multiplos | Lápis reabre a modal com os valores salvos (múltiplos) | — não rodou |
| NMTZ-10435 | ct24-editar-multiplos-mantendo-quantidade | Editar regra por múltiplos mantendo a quantidade, sem acusar duplicidade | — não rodou |
| NMTZ-10435 | ct25-editar-multiplos-para-quantidade-ja-usada | Bloquear edição de múltiplos para quantidade já usada em outra regra | — não rodou |
| NMTZ-10435 | ct26-grade-reflete-edicao-multiplos | Grade reflete a edição de % da regra por múltiplos | — não rodou |
| NMTZ-10435 | ct27-excluir-regra-multiplos-pela-lixeira | Excluir regra por múltiplos pela lixeira | — não rodou |
| NMTZ-10435 | ct28-quantidade-multipla-liberada-apos-exclusao | Quantidade múltipla liberada para novo cadastro depois da exclusão | — não rodou |
| NMTZ-10435 | ct29-campos-do-desconto-por-quantidade | Campos exibidos ao escolher Desconto por quantidade | — não rodou |
| NMTZ-10435 | ct30-qtd-inicial-somente-numerica | Qtd inicial aceita só valores numéricos | — não rodou |
| NMTZ-10435 | ct31-qtd-inicial-zero-ou-negativa | Bloquear Qtd inicial zero ou negativa | — não rodou |
| NMTZ-10435 | ct32-qtd-final-somente-numerica | Qtd final aceita só valores numéricos | — não rodou |
| NMTZ-10435 | ct33-qtd-final-menor-ou-igual-a-inicial | Bloquear Qtd final menor ou igual à inicial | — não rodou |
| NMTZ-10435 | ct34-percentual-faixa-digitacao | % Desconto (faixa): só números, até 2 casas, com % | — não rodou |
| NMTZ-10435 | ct35-faixa-percentual-limites-5-50-100-0 | Salvar faixa com % 5,50, 100 e 0 | — não rodou |
| NMTZ-10435 | ct36-faixa-percentual-negativo-ou-acima-de-100 | Bloquear % da faixa negativo ou acima de 100 | — não rodou |
| NMTZ-10435 | ct37-varias-faixas-sem-sobreposicao | Várias faixas sem sobreposição no mesmo item | — não rodou |
| NMTZ-10435 | ct38-faixa-sobreposta-bloqueada | Bloquear faixa sobreposta (limite, duplicada, parcial, que engloba) | — não rodou |
| NMTZ-10435 | ct39-faixa-posterior-permitida | Permitir faixa posterior 11-15 | — não rodou |
| NMTZ-10435 | ct40-faixa-campos-obrigatorios-em-branco | Bloquear faixa com campos em branco | — não rodou |
| NMTZ-10435 | ct41-grade-faixa-colunas-e-linha | Grade de faixas: colunas e linha | — não rodou |
| NMTZ-10435 | ct42-icones-editar-e-excluir-faixa | Ícones de lápis e lixeira na faixa | — não rodou |
| NMTZ-10435 | ct43-lapis-carrega-valores-faixa | Lápis reabre a modal com os valores da faixa | — não rodou |
| NMTZ-10435 | ct44-editar-faixa-desconsidera-a-propria | Editar faixa sem acusar sobreposição com ela mesma | — não rodou |
| NMTZ-10435 | ct45-editar-faixa-que-passa-a-sobrepor | Bloquear edição que faz a faixa sobrepor outra | — não rodou |
| NMTZ-10435 | ct46-grade-reflete-edicao-da-faixa | Grade reflete a edição da faixa | — não rodou |
| NMTZ-10435 | ct47-excluir-faixa-mantendo-as-demais | Excluir faixa pela lixeira mantendo as demais | — não rodou |
| NMTZ-10435 | ct50-faixa-liberada-apos-exclusao | Faixa liberada para novo cadastro depois da exclusão | — não rodou |
| NMTZ-10435 | plano-tipo-bloqueado-com-regra-de-quantidade | Tipo de desconto pré-selecionado e bloqueado com regra de quantidade | — não rodou |
| NMTZ-10435 | plano-tipo-bloqueado-com-regra-de-multiplos | Tipo de desconto pré-selecionado e bloqueado com regra de múltiplos | — não rodou |
| NMTZ-10435 | plano-tipo-bloqueado-na-edicao-com-duas-regras | Tipo de desconto bloqueado ao editar com 2 ou mais regras | — não rodou |
| NMTZ-10435 | plano-editar-unica-regra-trocando-o-tipo | Editar a única regra trocando o tipo de desconto | — não rodou |
| NMTZ-10435 | plano-quantidade-segue-casas-decimais-da-unidade | Qtd inicial/final seguem as casas decimais da unidade de medida | — não rodou |
| NMTZ-10435 | plano-regressao-abrir-item-com-descontos | Regressão: abrir item com descontos cadastrados | — não rodou |
| NMTZ-10435 | plano-regressao-salvar-item-sem-mexer-na-aba | Regressão: salvar o item alterando outro campo mantém as regras | — não rodou |
| NMTZ-10435 | plano-regressao-copiar-item-nao-leva-descontos | Regressão: copiar item não copia as regras de desconto | — não rodou |
| NMTZ-10435 | plano-regressao-utilizar-item-existente | Regressão: "Utilizar" item existente em novo cadastro | — não rodou |
| NMTZ-10435 | plano-regressao-aba-custos | Regressão: aba Custos continua funcionando | — não rodou |
| NMTZ-10435 | add-fechar-pelo-x-e-esc-nao-salva | Fechar a modal pelo X e pela tecla Esc não aplica o que foi digitado | — não rodou |
| NMTZ-10435 | add-quantidade-multipla-muito-grande | Quantidade múltipla muito grande (estouro de inteiro) não derruba o salvamento | — não rodou |
| NMTZ-10435 | zz-limpeza-itens-sem-regras | Limpeza: itens A a G voltam a ficar sem regras | — não rodou |
| NMTZ-12318 | caso-01-botao-replicar-aba-descontos-por-estado-do-item | Exibir o botão Replicar para Tabelas de Preço na aba DESCONTOS conforme o estado do item | — não rodou |
| NMTZ-12318 | caso-02-modal-pre-seleciona-tabelas-do-item-e-busca-vigentes | Apresentar na modal as Tabelas de Preço vigentes, com as tabelas do item pré-selecionadas | — não rodou |
| NMTZ-12318 | caso-03-adicionar-todos-e-selecao-individual | Marcar e desmarcar tabelas individualmente e pela opção Adicionar Todos | — não rodou |
| NMTZ-12318 | caso-04-modal-sem-tabelas-selecionadas-item-fora-de-tabelas | Apresentar a modal sem tabelas selecionadas quando o item não está em nenhuma Tabela de Preço | — não rodou |
| NMTZ-12318 | caso-25-nao-habilitar-botao-replicar-item-fora-de-tabelas | Não habilitar o botão replicar para tabela de preço | — não rodou |
| NMTZ-12318 | r02-replicar-com-alteracao-nao-salva-avisa-e-nao-abre-modal | Bloquear a replicação quando o desconto do item foi alterado e ainda não foi salvo | — não rodou |
| NMTZ-12318 | caso-05-confirmar-sem-tabela-selecionada-nao-replica | Não executar a replicação ao confirmar sem nenhuma tabela selecionada | — não rodou |
| NMTZ-12318 | caso-08-bloqueia-tabela-com-mesmo-parametro-de-preco | Bloquear a replicação para tabela que divide o parâmetro de venda com outra tabela que já possui o item | — não rodou |
| NMTZ-12318 | caso-22-bloqueio-de-uma-tabela-nao-grava-nenhuma | Não gravar nenhuma tabela quando uma das tabelas selecionadas for bloqueada na validação | — não rodou |
| NMTZ-12318 | caso-07-inclui-item-em-tabela-que-ainda-nao-o-possui | Incluir o item na Tabela de Preço selecionada que ainda não o possui | — não rodou |
| NMTZ-12318 | caso-26-nao-replicar-o-item-na-tabela-de-preco | Não replicar o item na tabela de preço | — não rodou |
| NMTZ-12318 | caso-06-replicacao-so-apos-salvar-o-item | Executar a replicação somente após a conclusão do salvamento do cadastro do item | — não rodou |
| NMTZ-12318 | caso-09-substitui-faixas-sobrepostas | Substituir na Tabela de Preço as faixas de quantidade sobrepostas à faixa replicada do item | — não rodou |
| NMTZ-12318 | caso-10-mantem-faixas-sem-sobreposicao | Incluir a faixa de quantidade replicada mantendo as faixas existentes sem sobreposição | — não rodou |
| NMTZ-12318 | caso-11-substitui-multiplo-coincidente | Substituir na Tabela de Preço a regra de múltiplo coincidente com a regra replicada | — não rodou |
| NMTZ-12318 | caso-12-inclui-multiplo-nao-coincidente | Incluir a regra de múltiplo não coincidente mantendo as regras existentes | — não rodou |
| NMTZ-12318 | caso-13-remove-regras-de-tipo-diferente | Remover da Tabela de Preço as regras do tipo diferente do tipo replicado | — não rodou |
| NMTZ-12318 | caso-14-remove-regra-excluida-do-item | Remover da Tabela de Preço a regra que foi excluída do cadastro do item | — não rodou |
| NMTZ-12318 | caso-15-tabelas-nao-selecionadas-ficam-inalteradas | Manter inalteradas as Tabelas de Preço não selecionadas na modal | — não rodou |
| NMTZ-12318 | caso-16-item-sem-compartilhamento-salva-sem-dialogo | Salvar o item sem compartilhamento entre filiais sem apresentar o diálogo de replicação | — não rodou |
| NMTZ-12318 | caso-23-excluir-todas-regras-do-item-mantem-tabelas | Manter as regras das Tabelas de Preço quando todas as regras do item são excluídas | — não rodou |
| NMTZ-12318 | caso-17-nao-replicar-mantem-so-na-filial-atual | Manter a alteração dos descontos somente na filial atual ao recusar a replicação | — não rodou |
| NMTZ-12318 | caso-18-replica-filial-b-e-aplica-na-tabela-compartilhada | Replicar os descontos para a filial compartilhada aplicando as regras nas Tabelas de Preço compartilhadas | ⚠️ ERRO |
| NMTZ-12318 | caso-19-substitui-regra-conflitante-da-tabela-compartilhada | Substituir a regra conflitante da Tabela de Preço compartilhada na replicação entre filiais | ⚠️ ERRO |
| NMTZ-12318 | caso-20-nao-inclui-item-na-filial-destino-em-tabela-so-da-origem | Não incluir o item na filial de destino em Tabela de Preço que só o possui na filial de origem | ⚠️ ERRO |
| NMTZ-12318 | caso-24-remove-na-filial-destino-regras-que-nao-existem-na-origem | Remover na filial de destino as regras de desconto que não existem na filial de origem | ⚠️ ERRO |
| NMTZ-12472 | 01 | Criar ID_ITEM próprio ao utilizar a sugestão conforme o compartilhamento do item com a filial logada | — não rodou |
| NMTZ-12472 | 02 | Preencher o cadastro com os dados do item sugerido deixando pendentes apenas o Grupo e o Local de Estoque | ⚠️ ERRO |
| NMTZ-12472 | 02c | Salvar a cópia do item sugerido (sem código de barras) informando Grupo e Local de Estoque | — não rodou |
| NMTZ-12472 | 03 | Apresentar os campos ID_ITEM e ID_ITEM_FILIAL somente após salvar o cadastro | — não rodou |
| NMTZ-12472 | 05 | Manter um item por filial após utilizar a sugestão em empresa com duas filiais | — não rodou |
| NMTZ-12472 | 06 | Criar a cópia sem composição, itens similares e categorias de compartilhamento | — não rodou |
| NMTZ-12472 | 07 | Copiar uma única vez a embalagem do agrotóxico sugerido | — não rodou |
| NMTZ-12472 | 02b | Copiar os códigos de barras e embalagens do item sugerido e salvar a cópia | — não rodou |
| NMTZ-12472 | 11 | Bloquear o código de barras duplicado dentro da mesma filial | — não rodou |
| NMTZ-12472 | 18 | Recusar por duplicidade a sugestão de item que já existe na filial logada | — não rodou |
| NMTZ-12472 | 19 | Manter o cadastro de item fora da modal de sugestão | — não rodou |
| NMTZ-12472 | 20 | Copiar os dados de medicamento, semente, origem de combustível e integrações do item sugerido | — não rodou |
| NMTZ-12472 | 21 | Bloquear o salvamento quando o código de barras copiado já existe em outro item da filial logada | — não rodou |
| NMTZ-12472 | 04 | Manter o item original da filial 1 inalterado após o cadastro pela sugestão | — não rodou |

## Moeda diária

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12072 | caso-22-banco-moeda-diaria-e-baixas-do-cenario | Conferir no banco as cotações cadastradas, as baixas gravadas e C, H e I quitados (gravados pela tela no preparo do cenário) | — não rodou |

## Nota Fiscal

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12454 | caso-07-devolucao-parcial-10-un-devolve-4-desconto-proporcional | Caso de Teste 07 - Exportar a devolução parcial de item com desconto proporcional à quantidade devolvida | ✅ OK |
| NMTZ-9487 | nota-rejeitada-sem-6102 | Pré-condição: pedido com defensivo que emite e que não emite faturado sem o 6102 gera NF-e não autorizada | — não rodou |
| NMTZ-9487 | CT01 | Ocultar campos na edição completa — defensivo não emite | — não rodou |
| NMTZ-9487 | CT02 | Ocultar campos na tela simplificada — não emite | — não rodou |
| NMTZ-9487 | CT03 | Exibir + obrigatoriedade na edição completa — emite | — não rodou |
| NMTZ-9487 | CT04 | Exibir + obrigatoriedade na simplificada — emite | — não rodou |
| NMTZ-9487 | CT06 | Edição de item com defensivo que emite, usuário só com NOTA_FISCAL | — não rodou |
| NMTZ-9487 | CT07 | Defensivo/Cultura/Diagnóstico na completa (emite e não emite) | — não rodou |
| NMTZ-9487 | CT08 | Defensivo/Cultura/Diagnóstico na simplificada | — não rodou |
| NMTZ-9487 | A02 | Defensivo que emite com Obriga Equipamento desligado (outra filial/config) | — não rodou |
| NMTZ-9487 | A03 | Item sem pedido (nota manual) com defensivo que emite: campos não aparecem | — não rodou |
| NMTZ-9487 | A04 | Salvar o item que emite sem preencher padrão/equipamento | — não rodou |
| NMTZ-9487 | A01 | Nota rejeitada com 2 itens (emite + não emite): corrigir CFOP e retransmitir sem preencher campos do não-emite | ❌ FALHOU |
| NMTZ-9487 | CT05 | Emissão e receituário sem impacto | — não rodou |

## Pedido Venda

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12318 | caso-21-pedido-de-venda-usa-desconto-replicado | Aplicar no Pedido de Venda o desconto por quantidade replicado | ⚠️ ERRO |
| NMTZ-9487 | nota-rejeitada-sem-6102 | Pré-condição: pedido com defensivo que emite e que não emite faturado sem o 6102 gera NF-e não autorizada | — não rodou |
| NMTZ-9487 | A05 | Pedido de venda: itens que não emitem continuam sem os campos | — não rodou |
| NMTZ-9487 | CT05 | Emissão e receituário sem impacto | — não rodou |

## Pessoa

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-10999 | 05 | Desconsiderar os complementos e os endereços inativos da pessoa | — não rodou |
| NMTZ-10999 | 20 | Listar no relatório a pessoa cadastrada sem a marcação de cliente | — não rodou |
| NMTZ-12072 | caso-02-filtro-data-cotacao-hoje-bloqueada-sem-moeda-libera-com-dolar | Data de Cotação nasce com hoje e bloqueada, libera com Dólar, volta para hoje ao remover o chip e ao Limpar, e o histórico da pessoa abre assim | — não rodou |

## Receituário Agronômico

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-9487 | A02 | Defensivo que emite com Obriga Equipamento desligado (outra filial/config) | — não rodou |

## Relatório Contas a Pagar

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12072 | caso-21-contas-a-pagar-sem-moeda-tela-pdf-csv-xls | Contas a Pagar por Pessoa e por Data de Vencimento, entrada de 01/03/2026 a 31/03/2026: nada de moeda na tela, PDF, CSV e XLS e total da tela igual à API | — não rodou |

## Relatório Contas a Receber

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12072 | caso-01-filtro-moeda-indexadora-chips-dolar-libra-sem-real | Moeda Indexadora entre Data de Pagamento e Data de Cotação, lista sem Real e Dólar e Libra selecionados juntos como chips por nome | — não rodou |
| NMTZ-12072 | caso-02-filtro-data-cotacao-hoje-bloqueada-sem-moeda-libera-com-dolar | Data de Cotação nasce com hoje e bloqueada, libera com Dólar, volta para hoje ao remover o chip e ao Limpar, e o histórico da pessoa abre assim | — não rodou |
| NMTZ-12072 | caso-03-filtro-data-cotacao-vazia-ou-futura-nao-gera | Com Dólar, Data de Cotação vazia ou de amanhã não gera o relatório; o calendário desabilita os dias futuros | — não rodou |
| NMTZ-12072 | caso-04-relatorio-lista-so-duplicatas-das-moedas-selecionadas | Pessoa 16 em outubro: Dólar lista 1, 2, 3 e 5; Dólar e Libra inclui o 4; o 6 (sem moeda) nunca; Peso na pessoa 41 com cotação na emissão 0,0035 em tela, API, PDF e XLS | — não rodou |
| NMTZ-12072 | caso-05-relatorio-sem-moeda-tres-agrupamentos-como-hoje | Pessoa 16 sem moeda em Pessoa, Complemento e Data de Vencimento, e com Itens da NF, Resumo Faixa de Dias e Posição retroativa: 6 documentos, sem nada de moeda, valores iguais ao banco | — não rodou |
| NMTZ-12072 | caso-06-filtro-cotacao-ausente-bloqueia-geracao | Moeda sem cotação na Data de Cotação bloqueia com mensagem única; só a moeda com cotação gera | — não rodou |
| NMTZ-12072 | caso-07-relatorio-colunas-atuais-cabecalho-data-cotacao-e-tema | Dólar@02/11: colunas atuais mantidas, B igual ao relatório sem moeda, cabeçalho com Data de Cotação e "Somente duplicatas com moeda indexadora" (tela, CSV, PDF, XLS) e legibilidade nos temas claro e escuro | — não rodou |
| NMTZ-12072 | caso-08-1-relatorio-linha-moeda-cotacao-em-a-e-e | Duplicata A (US$ 200, em aberto) e E (£ 100): linha da moeda com nome, valor na moeda, cotação na emissão e "Cotação em 02/11/2026" | — não rodou |
| NMTZ-12072 | caso-08-2-relatorio-cotacao-de-cada-baixa-b-e-f | B (baixas de 20/10 e 22/10) e F (24/10 e 27/10): cada baixa na sua linha com a cotação do dia; centavos conferidos com 2 casas e com A@26/10 (5,123456) | — não rodou |
| NMTZ-12072 | caso-08-3-relatorio-cotacao-na-baixa-quitada-c-h-i | C (pessoa 16) e H e I (pessoa 41), quitadas em 30/10: a linha da moeda mostra "Cotação na baixa (30/10/2026)" 5,3000 e não "Cotação em" | — não rodou |
| NMTZ-12072 | caso-09-saldo-indexado-g-cotacao-c1-c2 | G (US$ 500, emissão gravada a 6,00) em 02/11 (5,50) e 03/11 (4,50) e A (+100,00) | — não rodou |
| NMTZ-12072 | caso-10-relatorio-quitada-uma-baixa-c-cotacao-c1-c2 | C quitada em uma baixa (30/10 a 5,30) com Data de Cotação 02/11 e 03/11; H e I (quitadas pela proposta) registradas | — não rodou |
| NMTZ-12072 | caso-11-relatorio-b-baixas-pela-cotacao-do-dia-e-saldo-aberto | B com baixas de R$ 260 (20/10 a 5,20) e R$ 240 (22/10 a 4,80): só o saldo em aberto muda com a Data de Cotação | — não rodou |
| NMTZ-12072 | caso-12-relatorio-multa-juros-descontos-iguais-com-e-sem-moeda | Acréscimo Recebido, Desconto Concedido, Multa+Juros, Pontualidade e Antecipação iguais com Dólar@02/11 e sem moeda, documento a documento (pessoas 16 e 41) | — não rodou |
| NMTZ-12072 | caso-13-relatorio-totais-saldo-indexado-variacao-tres-agrupamentos | Pessoa 16 com Dólar e Libra@02/11 em Pessoa, Complemento e Data de Vencimento: totais do grupo, Total Filial, Total Geral, por Situação e por Moeda; sem moeda sem esses totais | — não rodou |
| NMTZ-12072 | caso-14-relatorio-total-por-moeda-dolar-e-libra-separados | Pessoa 16 com Dólar, Libra e Euro@02/11: Dólar US$ 800,00 e Libra £ 100,00 em colunas separadas, sem somar, e Euro em nenhum total (Pessoa e Data de Vencimento) | — não rodou |
| NMTZ-12072 | caso-15-pdf-informacoes-de-moeda-tres-agrupamentos | PDF da pessoa 16 com Dólar e Libra@02/11 em Pessoa, Complemento e Data de Vencimento: cabeçalho, Saldo Indexado e Variação por documento, linha da moeda e cotações das baixas | — não rodou |
| NMTZ-12072 | caso-15-pdf-linha-divisoria-entre-blocos-visual | Layout do PDF: linha divisória entre os blocos de cada documento (conferência visual) | — não rodou |
| NMTZ-12072 | caso-16-pdf-totais-iguais-aos-da-tela | PDF da pessoa 16 com Dólar e Libra@02/11: total do grupo, Total Filial, Total Geral, Total por Situação e Total por Moeda com os mesmos valores da tela | — não rodou |
| NMTZ-12072 | caso-17-pdf-csv-xls-sem-moeda-tres-agrupamentos | Pessoa 16 sem moeda em Pessoa, Complemento e Data de Vencimento: PDF, CSV e XLS sem nada de moeda e CSV com as 18 colunas de hoje | — não rodou |
| NMTZ-12072 | caso-18-csv-xls-seis-colunas-de-moeda | CSV e XLS da pessoa 16 com Dólar e Libra@02/11: 6 colunas no fim do CSV com os valores de A (e formato do Jira) e XLS com cabeçalho, linha da moeda, baixas e totais | — não rodou |
| NMTZ-12072 | caso-19-relatorio-filtro-data-pagamento-todas-baixas-b | Pessoa 16, Dólar@02/11 e Data de Pagamento de 20/10 a 20/10: B recebe só a 1ª baixa em Valor Recebido, lista as duas baixas e a variação continua +50,00 | — não rodou |
| NMTZ-12072 | caso-20-relatorio-posicao-retroativa-so-baixas-ate-a-data-b | Pessoa 16, Dólar@02/11 e Posição retroativa 21/10/2026: B mostra só a 1ª baixa, Saldo Indexado 825,00 e Variação +85,00 | — não rodou |
| NMTZ-12072 | caso-23-relatorio-f-duas-baixas-cotacao-de-cada-uma | F (US$ 200 baixada em duas baixas de US$ 100 a 5,10 e 5,00) com Dólar@02/11: recebido convertido 1.010,00, Saldo Indexado 0,00 e Variação -30,00 | — não rodou |
| NMTZ-12072 | caso-24-relatorio-i-quitada-com-desconto-saldo-zero | I (quitada em 30/10 com desconto de R$ 10) com Dólar@02/11: Saldo Indexado 0,00 e linha "Cotação na baixa (30/10/2026)" sem "Cotação em" | — não rodou |
| NMTZ-12072 | caso-25a-relatorio-b2-baixa-estornada-desconsiderada | B2 (baixa de 22/10 estornada) com Dólar@02/11: só a baixa de 20/10 aparece, Saldo Indexado 825,00 e Variação +85,00 | — não rodou |
| NMTZ-12072 | caso-25b-relatorio-casas-decimais-peso-e-cotacao-26-10 | Peso 0,0035 na emissão (tela, PDF, CSV e XLS), Dólar de 5,123456 em 26/10 e cotações das baixas (5,2000 e 4,8000) com 4 casas | — não rodou |
| NMTZ-12072 | a01-relatorio-total-filial-tela-pdf-xls | Com Dólar e Libra@02/11 comparar o Total Filial da tela com o do PDF e o do XLS | — não rodou |
| NMTZ-12072 | a02-relatorio-data-cotacao-anterior-a-emissao-a | A com Data de Cotação 12/10/2026 (antes da emissão em 15/10, Dólar a 5,10): Saldo Indexado 1.020,00 e Variação +20,00 | — não rodou |
| NMTZ-12072 | a03-relatorio-pessoa-sem-documento-na-moeda-libra-p2 | Pessoa 41 com só Libra@02/11 (a pessoa não tem duplicata em Libra): relatório sem documentos e sem erro | — não rodou |

## Relatórios Financeiro

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12288 | CT23 | Demais rotinas de Relatórios » Financeiro e a tela de Empréstimos (filtrar, ordenar, abrir, salvar, baixar e estornar) seguem funcionando | — não rodou |

## Retorno Embalagens Defensivos

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12554 | caso-10-relatorio-retorno-so-notas-de-venda | Caso de Teste 10 - Manter o Relatório de Retorno Embalagens Defensivos restrito às notas fiscais de Venda | — não rodou |

## Tabela de Preço

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12318 | r02-replicar-com-alteracao-nao-salva-avisa-e-nao-abre-modal | Bloquear a replicação quando o desconto do item foi alterado e ainda não foi salvo | — não rodou |
| NMTZ-12318 | caso-05-confirmar-sem-tabela-selecionada-nao-replica | Não executar a replicação ao confirmar sem nenhuma tabela selecionada | — não rodou |
| NMTZ-12318 | caso-08-bloqueia-tabela-com-mesmo-parametro-de-preco | Bloquear a replicação para tabela que divide o parâmetro de venda com outra tabela que já possui o item | — não rodou |
| NMTZ-12318 | caso-22-bloqueio-de-uma-tabela-nao-grava-nenhuma | Não gravar nenhuma tabela quando uma das tabelas selecionadas for bloqueada na validação | — não rodou |
| NMTZ-12318 | caso-07-inclui-item-em-tabela-que-ainda-nao-o-possui | Incluir o item na Tabela de Preço selecionada que ainda não o possui | — não rodou |
| NMTZ-12318 | caso-26-nao-replicar-o-item-na-tabela-de-preco | Não replicar o item na tabela de preço | — não rodou |
| NMTZ-12318 | caso-06-replicacao-so-apos-salvar-o-item | Executar a replicação somente após a conclusão do salvamento do cadastro do item | — não rodou |
| NMTZ-12318 | caso-09-substitui-faixas-sobrepostas | Substituir na Tabela de Preço as faixas de quantidade sobrepostas à faixa replicada do item | — não rodou |
| NMTZ-12318 | caso-10-mantem-faixas-sem-sobreposicao | Incluir a faixa de quantidade replicada mantendo as faixas existentes sem sobreposição | — não rodou |
| NMTZ-12318 | caso-11-substitui-multiplo-coincidente | Substituir na Tabela de Preço a regra de múltiplo coincidente com a regra replicada | — não rodou |
| NMTZ-12318 | caso-12-inclui-multiplo-nao-coincidente | Incluir a regra de múltiplo não coincidente mantendo as regras existentes | — não rodou |
| NMTZ-12318 | caso-13-remove-regras-de-tipo-diferente | Remover da Tabela de Preço as regras do tipo diferente do tipo replicado | — não rodou |
| NMTZ-12318 | caso-14-remove-regra-excluida-do-item | Remover da Tabela de Preço a regra que foi excluída do cadastro do item | — não rodou |
| NMTZ-12318 | caso-15-tabelas-nao-selecionadas-ficam-inalteradas | Manter inalteradas as Tabelas de Preço não selecionadas na modal | — não rodou |
| NMTZ-12318 | caso-23-excluir-todas-regras-do-item-mantem-tabelas | Manter as regras das Tabelas de Preço quando todas as regras do item são excluídas | — não rodou |
| NMTZ-12318 | caso-18-replica-filial-b-e-aplica-na-tabela-compartilhada | Replicar os descontos para a filial compartilhada aplicando as regras nas Tabelas de Preço compartilhadas | ⚠️ ERRO |
| NMTZ-12318 | caso-19-substitui-regra-conflitante-da-tabela-compartilhada | Substituir a regra conflitante da Tabela de Preço compartilhada na replicação entre filiais | ⚠️ ERRO |
| NMTZ-12318 | caso-20-nao-inclui-item-na-filial-destino-em-tabela-so-da-origem | Não incluir o item na filial de destino em Tabela de Preço que só o possui na filial de origem | ⚠️ ERRO |
| NMTZ-12318 | caso-24-remove-na-filial-destino-regras-que-nao-existem-na-origem | Remover na filial de destino as regras de desconto que não existem na filial de origem | ⚠️ ERRO |
| NMTZ-12318 | caso-27-replicar-descontos-pela-tabela-de-preco | Replicar descontos por meio da tabela de preço | ⚠️ ERRO |

## Tributação

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-9487 | tributacao-6102-desligar | Pré-condição: desligar a linha do CFOP 6102 (PR → RS) da tributação ICMS 490 com Data final = ontem | — não rodou |
| NMTZ-9487 | tributacao-6102-religar | Restaurar a linha do CFOP 6102 da tributação ICMS 490 (limpar a Data final) | ✅ OK |

## Vendas por Representante

| Tarefa | Caso | O que testa | Última execução |
|---|---|---|---|
| NMTZ-12454 | caso-01-devolucao-nf-50841-desconto-negativo | Caso de Teste 01 - Exportar o Valor Total Desconto Item com o mesmo sinal do item nas notas de devolução | — não rodou |
| NMTZ-12454 | caso-02-total-csv-fecha-com-total-da-tela | Caso de Teste 02 - Fechar o total do CSV com o total apresentado na tela | — não rodou |
| NMTZ-12454 | caso-03-total-por-vendedor-csv-fecha-com-tela | Caso de Teste 03 - Fechar o total de cada vendedor do CSV com o total da tela | — não rodou |
| NMTZ-12454 | caso-04-vendas-sem-alteracao-desconto-positivo | Caso de Teste 04 - Manter o desconto positivo nas notas de venda do CSV | — não rodou |
| NMTZ-12454 | caso-05-sem-considerar-devolucoes-nenhuma-linha-devolucao | Caso de Teste 05 - Exportar o CSV sem devoluções com a opção considerar devoluções desmarcada | — não rodou |
| NMTZ-12454 | caso-06-devolucao-sem-desconto-nf-50575-zero-sem-sinal | Caso de Teste 06 - Exportar a devolução de item sem desconto com o campo de desconto zerado | — não rodou |
| NMTZ-12454 | caso-07-devolucao-parcial-10-un-devolve-4-desconto-proporcional | Caso de Teste 07 - Exportar a devolução parcial de item com desconto proporcional à quantidade devolvida | ✅ OK |
| NMTZ-12454 | adicionado-01-cada-nota-de-devolucao-fecha-com-valor-contabil | Adicionado - Em cada nota de devolução, a soma item − desconto de seus itens é igual ao Valor Contabil Nota | — não rodou |
| NMTZ-12454 | adicionado-02-colunas-de-desconto-da-nota-e-custo-nao-mudam | Adicionado - Valor Desconto Nota e as demais colunas das devoluções ficam como antes (sem regressão) | — não rodou |
| NMTZ-12454 | adicionado-03-filtro-por-vendedor-com-devolucao-csv-fecha-com-tela | Adicionado - Filtrando só um vendedor com devolução, o CSV continua fechando com a tela | ✅ OK |
