# Bancos: conta bancária, boletos, remessa, retorno, DDA e conciliação

## Conta Bancária/Caixa (`/fiscal/configuracao-portador/form?id=N`)
- Tipo de transmissão Híbrido só aparece com banco BB/Sicredi e Provedor Interno; exige Client ID, Client Secret, Application Key e Série do Certificado (sem eles o Salvar não grava e não avisa). Trocar o **Tipo** de Híbrido para outro pede confirmação e apaga as credenciais; trocar só o **Formato** (CNAB 240 ↔ 400) não apaga, mas deixa a Espécie de título inválida até escolher de novo.
- Editar uma credencial salva (boleto híbrido ou DDA) mostra aviso e limpa as três para nova digitação (regra confirmada).
- Banco Inter (077): agência 0001, Provedor Interno, CNAB 400, carteira 110/112/121; com 112/121 a "Emissão de boletos" fica em "Banco Emite e Numera", bloqueada. Cadastro novo exige Estabelecimentos, Número convênio e Número da última remessa (sem eles o Salvar não grava). Gerar Boleto na 112 grava `HISTORICO_BOLETO` (nosso número 0) e avisa que o boleto é obtido no Internet Banking.
- Consulta DDA: checkbox `#consultaDda` (clicar em `.p-checkbox-box`; só banco 001) abre "Configuração DDA" (`#ddaClientId`, `#ddaClientSecret`, `#ddaApplicationKey`, `#ddaAmbiente`). Grava `CONFIGURACAO_PORTADOR_DDA` (segredo cifrado); ao reabrir, vazio no salvar = manter.
- Remessa de pagamento CNAB 240 exige convênio na aba REMESSA PAGAMENTO. No retorno de pagamento, "estabelecimento sem permissão" usa a lista "Filiais" dessa aba, não a da aba principal.

## Emissão de boleto
- Duplicatas a Receber (form) ⋮: Gerar Boleto (Enviar por E-mail, Gerar PDF, Conta Bancária → Emitir) e Reimprimir Boleto. Não há emissão em lote. Duplicata em conta CAIXA nasce sem boleto e pode receber um depois escolhendo outra conta.
- Reimprimir gera o PDF a partir do histórico, mas não regrava `HISTORICO_BOLETO.CODIGO_BARRAS`.
- Sicredi: nosso número = ano(2) + byte 2 + (Último nosso número + 1, 5 dígitos) + DV módulo 11 sobre agência(4) + posto(2) + convênio(5) + os 8 dígitos; posto = Dígito da agência (vazio vira 00). Reduzir o "Último nosso número" repete o número sem aviso.
- Data de vencimento vem desabilitada e é obrigatória: não existe duplicata sem vencimento pela tela.

## Boleto híbrido
- Banco: `HISTORICO_BOLETO` (TIPO_EMISSAO SIMPLES/HIBRIDO, TXID, EMV_PIX, LINHA_DIGITAVEL); log em `LOG_INTEGRACAO` (DATA_HORA em UTC) + `LOG_INTEGRACAO_BOLETO` (ETAPA VALIDACAO/AUTENTICACAO/CONSULTA/ENVIO). Token BB de homologação dura 600 s.
- Credenciais fictícias no BB de homologação: o token volta 403 com página HTML (não 401); as parcelas seguintes reaproveitam a falha recente. A tentativa consome nosso número mesmo sem boleto.

## Remessa Bancária (`/financeiro/gerar-remessa`)
- Filtros Estabelecimento, Data Emissão, Portador, Tipo de Ocorrência a Gerar e Situação no Banco (padrão "Boletos não enviados"). Conta Manual: escolher o portador já carrega a grade e fecha o painel (reabre pelo funil); botão "Gerar arquivo" ("Transmitir" nos outros tipos).
- Boleto híbrido só aparece na grade com "Todos os boletos" e nunca entra no arquivo.
- CNAB 400 do BB: registro de título é tipo 7 (+ complemento 5), sequencial nas posições 395-400. CNAB 240 Sicredi: o trailer de lote informa detalhes + 3.

## Retorno Bancário (`/financeiro/retorno-cobranca-bancaria`)
- Abas "Arquivo de retorno" e "Boleto híbrido". Na aba híbrida: `#estabelecimentoHibrido #contaBancariaHibrido #dataInicioHibrido #dataFimHibrido`, `p-dropdown#situacaoHibrido`, `#documentoHibrido`; período máximo de 31 dias.
- O retorno do híbrido só é gravado quando alguém pesquisa na aba (`POST /api/fiscal/retorno-boleto/pesquisar`); o BB de homologação leva alguns minutos para listar um pagamento novo. Tabelas `RETORNO_BOLETO` e `RETORNO_BOLETO_HISTORICO`.
- Ações do menu: "Visualizar boletos híbridos", "Consultar/reprocessar boletos híbridos" e "Aprovar boletos híbridos"; aprovar também exige "Permitir baixar duplicatas a receber".

## Consulta DDA (`/financeiro/consulta-dda`)
- Filtros num painel lateral (Empresa, Estabelecimento, Pessoa, Conta, datas de emissão e vencimento, Situação). `POST /api/fiscal/consulta-dda/duplicatas?page=N&size=30`; contas em `GET /api/fiscal/consulta-dda/contas?idsFilial=`.
- O filtro "Documento" é o filtro por coluna da grade, não um campo do painel.

## Conciliação de Contas (OFX/Manual)
- Gestão Caixa e Bancos › "Acessar Conciliação" → `/financeiro/conciliacao-bancaria`. O botão OFX abre a área de soltar arquivo; a conta é identificada por banco + número do `ACCTID` (o `BRANCHID` não é conferido). "Conciliações não encerradas" reabre pelo nome do arquivo.
- Movimento gerado pelo OFX: o marcador "Gerado automaticamente pelo OFX - …" fica numa linha própria (`tr.line-geracao-automatica`) abaixo do movimento. A tela não mostra o id do lançamento.
