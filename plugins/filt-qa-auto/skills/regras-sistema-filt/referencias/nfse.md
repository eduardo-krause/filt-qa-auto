# NFS-e: emissão, cancelamento e arrendamento

## Tela de emissão (natureza de modelo Recibo Provisório de Serviços)
- O card Acerto Financeiro só aparece depois do primeiro item. Em nota nova a Data Emissão vem desabilitada; com itens na grade, Pessoa e Complemento ficam desabilitados.
- Salvar já transmite ao Migrate (homologação): a nota termina "NFS-e Autorizada" ou "NFS-e Rejeitada - 999". "Copiar JSON enviado" (⋮) existe também nas rejeitadas; "XML da NFS-e" e "PDF da NFS-e" só nas autorizadas. O PDF abre em aba blob (não baixa); o XML às vezes não baixa pelo clique.
- Nota "pendente de envio / RPS não localizado na Migrate" mostra o botão Transmitir NFS-E (confirmar "Transmitir").
- Aba RETIDOS do item não tem marcação "ISS retido": informa-se base e alíquota. ISS retido em município sem regra de retenção é rejeitado (E0655).
- Série RPS já usada não pode ser excluída ("A série N já foi usada na emissão de notas e não pode ser excluída.").
- Toast técnico "configuracaoGeral is null" (contabilização não gerada) aparece em quase todo salvar; a nota salva mesmo assim.

## Cancelamento
- ⋮ › Cancelar NFS-e: Motivo* (Erro na emissão, Serviço não prestado, Duplicidade da nota) e Justificativa* (15 a 100 caracteres; só espaços é barrado).
- Duplicata baixada: aviso "A duplicata ... possui baixa financeira. É necessário estornar as baixas para prosseguir." e a janela não abre.
- A Auditoria registra "Documento cancelado" só com usuário e data/hora (sem motivo/justificativa).

## Arrendamento (subitem 99.03)
- "Código de tributação nacional" (Dados do Serviço) é obrigatório; para 99.03 as opções são 990301 a 990305 (6 dígitos, sem pontos).
- 990301, 990303 e 990305 abrem "Dados do Imóvel e Arrendamento", "Dados da Operação Imobiliária" e "Ajustes da Base de Cálculo IBS/CBS". Só com modelo Recibo Provisório de Serviços (com "Nota Fiscal de Serviço Eletrônica" não aparecem).
- CIB do imóvel precisa ter 8 caracteres e ser aceito pela homologação nacional (E0933 "Codigo CIB invalido", E1235 de tamanho); o cadastro de imóvel não salva sem CIB.
- NBS para 99.03: 1.1002.10.00 ou 1.1002.20.00 (E0323 sem ela); no XML sai sem pontos.
- XML autorizado com CIB: sem LocacaoItem, uma unidade imobiliária com o CIB e o ajuste dentro, sem endereço; tribISSQN 4 e natureza "4 - Não Incidência" no PDF. Descontos da locação saem proporcionais à copropriedade (vDescIncond/vDescCond) e o ajuste reduz a base IBS/CBS pela copropriedade.
- A classificação IBS/CBS vem do item (aba IBS CBS) e depende do CST (000 → 000001–000005; 200 → 200027; 221 → 221001).

## Erros de ambiente (não são da nota)
- E0084 (CNPJ sem estabelecimento no município emissor) e E0039 (município não parametrizado como emissor nacional): configuração do emitente no ambiente restrito.
- "HTTP 500 ... Could not create SSL/TLS secure channel": canal ERP↔Migrate; a nota fica "processando" e depois "pendente de envio".
