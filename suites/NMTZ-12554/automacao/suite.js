// NMTZ-12554 — Corrigir seleção de Notas Fiscais na Devolução de Embalagens de Defensivos
// Notas escolhidas da própria base 100765 (ids do banco), todas da pessoa 46 / filial 1000 salvo indicação.
const D = {
  filial: '1000', filialSC: '1001',
  pessoa: 'JOÃO RICARDO DOS SANTOS', recebedor: 'Ana',
  // Caso 1
  re_A: { numero: 6895, id: 4660 }, ef_A: { numero: 6894, id: 4659 }, vd_A: { numero: 6896, id: 4661 },
  // Caso 2
  dc: { pessoa: 'VMS SOLUCOES VIASOFT', numero: 618062, id: 4872 },
  ts: { pessoa: 'GRAN SOLUCOES AGRICOLAS LTDA|20.161.902/0002-06GRAN SOLUCOES AGRICOLAS LTDA', numero: 659, id: 4503 },
  os: { pessoa: 'GRAN SOLUCOES AGRICOLAS LTDA|20.161.902/0001-17GRAN SOLUCOES AGRICOLAS LTDA', numero: 45646398, id: 1045, filial: '1001' },
  // Caso 3
  semDef: { numero: 6898, id: 4663 },
  // Caso 5
  dv: { numero: 618060, id: 4868 }, cp: { numero: 984592152, id: 4932 },
  // Caso 6
  digitacao: { numero: 618121, id: 4935 }, cancelada: { numero: 7818122, id: 4936 },
  // Caso 7 (RE com quantidade 7; a base não tem Remessa com 10) e nota toda devolvida
  re_B: { numero: 10654, serie: '1', id: 3778 }, re_C: { numero: 6852, id: 4617 },
  // Caso 8 e 10
  re_D: { numero: 6892, id: 4657 },
  // Caso 9 (par EF/RE com a mesma quantidade)
  ef_E: { numero: 6849 }, re_E: { numero: 6850, id: 4615 },
};
const tem = (r, n) => !!(r[n] && r[n].ids.some((x) => x.id === r._id));
const via = (t, nota, pessoa, estab = D.filial) => t.passos.reag.devolucaoEmbalagemDefensivo.notasDisponiveis({ estabelecimento: estab, pessoa, numeros: [nota.numero] });
const lista = (r, nota) => (r[nota.numero] && r[nota.numero].ids) || [];
const aparece = (r, nota) => lista(r, nota).some((x) => x.id === nota.id);
const P = (t) => t.passos.reag.devolucaoEmbalagemDefensivo;

module.exports = {
  tarefa: 'NMTZ-12554',
  titulo: 'Corrigir seleção de Notas Fiscais na Devolução de Embalagens de Defensivos',
  at: { url: 'https://erp-homologacao-nmtz-12554.viasoftcloud.com.br', base: '100765 - REVENDA DE INSUMOS - PR, SC' },
  dados: D,
  casos: [
    { id: 'caso-01-notas-de-saida-de-qualquer-tipo-aparecem', titulo: 'Caso de Teste 01 - Apresentar para seleção as notas fiscais de saída da pessoa independentemente do tipo de operação',
      origem: 'Caso de Teste 01 / Critério 4.1', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'Remessa 6895, Venda 6896 e Venda para Entrega Futura 6894 aparecem no campo Nota fiscal da pessoa 46.',
      async executar(t) {
        for (const [nome, n] of [['Remessa de Mercadoria', D.re_A], ['Venda', D.vd_A], ['Venda para Entrega Futura', D.ef_A]]) {
          const r = await via(t, n, D.pessoa);
          t.confere(`${nome} ${n.numero} aparece para seleção`, aparece(r, n), true);
        }
      } },
    { id: 'caso-02-saidas-que-nao-sao-entrega-ao-cliente-aparecem', titulo: 'Caso de Teste 02 - Apresentar para seleção as notas fiscais de saída que não representam entrega ao cliente',
      origem: 'Caso de Teste 02 / Critério 4.1', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'Devolução de Compra 618062 (fornecedor), Transferência - Saída 659 e Outros - Saída 45646398 aparecem para o destinatário de cada uma.',
      async executar(t) {
        const rdc = await via(t, D.dc, D.dc.pessoa); t.confere('Devolução de Compra aparece', aparece(rdc, D.dc), true);
        const rts = await via(t, D.ts, D.ts.pessoa); t.confere('Transferência - Saída aparece', aparece(rts, D.ts), true);
        const ros = await via(t, D.os, D.os.pessoa, D.os.filial); t.confere('Outros - Saída aparece', aparece(ros, D.os), true);
      } },
    { id: 'caso-03-saida-sem-item-defensivo-nao-aparece', titulo: 'Caso de Teste 03 - Não apresentar nota fiscal de saída sem item classificado como Defensivo',
      origem: 'Caso de Teste 03 / Critério 4.1', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'A Venda 6898 (sem defensivo) não aparece.',
      async executar(t) {
        const q = await t.banco.valor('select count(*) from NOTA_FISCAL_ITEM i join ITEM_FILIAL f on f.ID_ITEM_FILIAL=i.ID_ITEM_FILIAL join ITEM it on it.ID_ITEM=f.ID_ITEM where i.ID_NOTA_FISCAL=? and it.EH_AGROTOXICO=1', [D.semDef.id]);
        t.confere('a nota não tem item defensivo (banco)', Number(q), 0);
        const r = await via(t, D.semDef, D.pessoa); t.confere('nota sem defensivo não aparece', aparece(r, D.semDef), false);
      } },
    { id: 'caso-04-grade-so-itens-defensivos', titulo: 'Caso de Teste 04 - Apresentar na grade somente os itens defensivos com embalagem pendente da nota selecionada',
      origem: 'Caso de Teste 04 / Critério 4.1 (3º item)', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'Nota 6896 tem 1 item defensivo e 1 não defensivo; a grade mostra só o defensivo com a quantidade da nota. (Adaptado: a base não tem Remessa com item não defensivo; usada Venda 6896.)',
      async executar(t) {
        const itens = await t.banco.consultar('select it.DESCRICAO d, it.EH_AGROTOXICO e, i.QUANTIDADE_COMERCIAL q from NOTA_FISCAL_ITEM i join ITEM_FILIAL f on f.ID_ITEM_FILIAL=i.ID_ITEM_FILIAL join ITEM it on it.ID_ITEM=f.ID_ITEM where i.ID_NOTA_FISCAL=?', [D.vd_A.id]);
        const def = itens.filter((x) => Number(x.e) === 1), nao = itens.filter((x) => Number(x.e) !== 1);
        t.confere('a nota tem 1 defensivo e 1 não defensivo (banco)', `${def.length}/${nao.length}`, '1/1');
        const g = await P(t).carregarGrade({ estabelecimento: D.filial, pessoa: D.pessoa, notas: [{ numero: D.vd_A.numero, serie: '66' }], recebedor: D.recebedor });
        t.confere('grade tem uma linha', g.length, 1);
        t.confere('a linha é o item defensivo', g[0].item, def[0].d);
        t.confere('quantidade pendente', Number(String(g[0].quantidade).replace(',', '.')), Number(def[0].q));
        t.confere('item não defensivo fora da grade', g.some((x) => x.item === nao[0].d), false);
      } },
    { id: 'caso-05-notas-de-entrada-nao-aparecem', titulo: 'Caso de Teste 05 - Não apresentar notas fiscais de entrada com item defensivo',
      origem: 'Caso de Teste 05 / Critério 4.1', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'Devolução de Venda emissão própria 618060 e Compra de terceiros 984592152 (ambas de entrada) não aparecem.',
      async executar(t) {
        const es = await t.banco.consultar('select nf.ID_NOTA_FISCAL id, nf.ENTRADA_SAIDA es from NOTA_FISCAL nf where nf.ID_NOTA_FISCAL in (?,?)', [D.dv.id, D.cp.id]);
        t.confere('as duas são de entrada (banco)', es.map((x) => x.es).join(''), 'EE');
        const a = await via(t, D.dv, D.pessoa); t.confere('Devolução de Venda própria não aparece', aparece(a, D.dv), false);
        const b = await via(t, D.cp, D.pessoa); t.confere('Compra de terceiros não aparece', aparece(b, D.cp), false);
      } },
    { id: 'caso-06-nota-digitacao-e-cancelada-nao-aparecem', titulo: 'Caso de Teste 06 - Não apresentar notas fiscais de saída não autorizadas ou canceladas',
      origem: 'Caso de Teste 06 / Critério 4.1', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'Venda 618121 (em digitação) e Venda 7818122 (cancelada) não aparecem.',
      async executar(t) {
        const s = await t.banco.consultar('select nf.ID_NOTA_FISCAL id, nf.ID_SITUACAO_DOCUMENTO sit, e.PROTOCOLO_AUTORIZACAO prot, e.DATA_CANCELAMENTO canc from NOTA_FISCAL nf left join NOTA_FISCAL_ELETRONICA e on e.ID_NOTA_FISCAL=nf.ID_NOTA_FISCAL where nf.ID_NOTA_FISCAL in (?,?) order by 1', [D.digitacao.id, D.cancelada.id]);
        t.confere('618121 sem protocolo (em digitação)', !s[0].prot, true);
        t.confere('7818122 cancelada (situação 3 / data de cancelamento)', Number(s[1].sit) === 3 && !!s[1].canc, true);
        const a = await via(t, D.digitacao, D.pessoa); t.confere('nota em digitação não aparece', aparece(a, D.digitacao), false);
        const b = await via(t, D.cancelada, D.pessoa); t.confere('nota cancelada não aparece', aparece(b, D.cancelada), false);
      } },
    { id: 'caso-07-nota-some-quando-nao-ha-embalagem-pendente', titulo: 'Caso de Teste 07 - Apresentar a nota fiscal de saída somente enquanto houver embalagem pendente de devolução',
      origem: 'Caso de Teste 07 / Critério 4.1', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'Remessa B (10654, 7 embalagens) com 3 devolvidas aparece com pendente 4 (7 - 3); Remessa C (6852, 1 embalagem) toda devolvida não aparece. (Adaptado: a base não tem Remessa com 10 embalagens.)',
      async executar(t) {
        const base = { estabelecimento: D.filial, pessoa: D.pessoa, recebedor: D.recebedor };
        await P(t).registrar({ ...base, notas: [{ numero: D.re_B.numero, serie: D.re_B.serie }], devolvidas: [{ serieNumero: '1/10654', quantidade: 3 }] });
        await P(t).registrar({ ...base, notas: [{ numero: D.re_C.numero, serie: '66' }], devolvidas: [{ serieNumero: '66/6852', quantidade: 1 }] });
        const b = await via(t, D.re_B, D.pessoa); t.confere('Remessa B aparece', aparece(b, D.re_B), true);
        const g = await P(t).carregarGrade({ ...base, notas: [{ numero: D.re_B.numero, serie: D.re_B.serie }] });
        t.confere('pendente da Remessa B = 7 - 3', Number(String(g[0].quantidade).replace(',', '.')), 4);
        const c = await via(t, D.re_C, D.pessoa); t.confere('Remessa C não aparece', aparece(c, D.re_C), false);
      } },
    { id: 'caso-08-devolucao-salva-no-filtro-da-listagem-e-do-relatorio', titulo: 'Caso de Teste 08 - Localizar a nota fiscal de remessa com devolução registrada no filtro Nota fiscal da listagem e do Relatório de Devolução',
      origem: 'Caso de Teste 08 / Critério 4.1', telas: ['Devolução Embalagens Defensivos', 'Devoluções Embalagens Defensivos'],
      esperado: 'Devolução de 1 embalagem da Remessa 6892: a nota aparece no filtro da listagem com o registro e no filtro do relatório, que mostra quantidade devolvida 1.',
      async executar(t) {
        // idempotente: se a devolução da 6892 já foi salva numa rodada anterior, reaproveita (a nota já não é mais oferecida)
        let dev = await t.banco.valor('select ID_DEVOLUCAO_EMBALAGEM_DEFENSIVO from DEVOLUCAO_EMBALAGEM_DEFENSIVO_NOTA_FISCAL_ITEM where ID_NOTA_FISCAL=? order by 1 desc limit 1', [D.re_D.id]);
        if (!dev) { const r = await P(t).registrar({ estabelecimento: D.filial, pessoa: D.pessoa, notas: [{ numero: D.re_D.numero, serie: '66' }], recebedor: D.recebedor, devolvidas: [{ serieNumero: '66/6892', quantidade: 1 }] }); dev = r.devolucao; }
        const r = { devolucao: dev };
        t.guardar('devolucao', dev);
        const l = await P(t).listagem({ estabelecimento: D.filial, numero: D.re_D.numero, serie: '66' });
        t.confere('a nota aparece no filtro da listagem', l.opcoes.some((o) => /66\s*\|\s*6892/.test(o)), true);
        t.confere('registro da devolução listado', l.linhas.some((x) => x.split(/\s+/)[0] === String(r.devolucao)), true);
        const rel = await P(t).relatorioDevolucoes({ estabelecimento: D.filial, nomeEstabelecimento: 'REVENDA DE INSUMOS (PR)', numero: D.re_D.numero, serie: '66' });
        t.confere('a nota aparece no filtro do relatório', /66\s*\|\s*6892/.test(JSON.stringify(rel.opcoes)), true);
        const reg = (rel.registros || []).filter((x) => JSON.stringify(x).includes('6892'));
        t.confere('relatório exibe o registro com quantidade devolvida 1', reg.some((x) => Number(x.quantidadeDevolvida) === 1), true);
      } },
    { id: 'caso-09-entrega-futura-e-remessa-controle-de-saldo', titulo: 'Caso de Teste 09 - Controlar o saldo de embalagens pendentes por nota fiscal na venda para entrega futura e na remessa correspondente',
      origem: 'Caso de Teste 09 / Critério 4.1', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'EF 6849 e RE 6850 (1 embalagem cada): grade com 1 pendente em cada; após devolver 1 pela RE, a RE some e a EF continua com 1 pendente. (Adaptado: par com 1 embalagem, a base não tem par de 10.)',
      async executar(t) {
        const base = { estabelecimento: D.filial, pessoa: D.pessoa, recebedor: D.recebedor };
        const g = await P(t).carregarGrade({ ...base, notas: [{ numero: D.ef_E.numero, serie: '66' }, { numero: D.re_E.numero, serie: '66' }] });
        const q = (s) => Number(String((g.find((x) => x.serieNumero === s) || {}).quantidade).replace(',', '.'));
        t.confere('EF 6849 pendente', q('66/6849'), 1); t.confere('RE 6850 pendente', q('66/6850'), 1);
        t.anotar('Passo "remover a EF da seleção" feito selecionando só a RE ao salvar.');
        await P(t).registrar({ ...base, notas: [{ numero: D.re_E.numero, serie: '66' }], devolvidas: [{ serieNumero: '66/6850', quantidade: 1 }] });
        const re = await via(t, { numero: D.re_E.numero, id: D.re_E.id }, D.pessoa); t.confere('RE 6850 some depois de devolvida', aparece(re, D.re_E), false);
        const ef = await P(t).carregarGrade({ ...base, notas: [{ numero: D.ef_E.numero, serie: '66' }] });
        t.confere('EF 6849 continua com 1 pendente', Number(String(ef[0].quantidade).replace(',', '.')), 1);
      } },
    { id: 'caso-10-relatorio-retorno-so-notas-de-venda', titulo: 'Caso de Teste 10 - Manter o Relatório de Retorno Embalagens Defensivos restrito às notas fiscais de Venda',
      origem: 'Caso de Teste 10 / Critério 4.1', telas: ['Retorno Embalagens Defensivos'], depende: 'caso-08-devolucao-salva-no-filtro-da-listagem-e-do-relatorio',
      esperado: 'Para a pessoa 46, o relatório lista a Venda 6896 e não lista a Remessa 6892 (com devolução do caso 08).',
      async executar(t) {
        const rel = await P(t).relatorioRetorno({ estabelecimento: D.filial, nomeEstabelecimento: 'REVENDA DE INSUMOS (PR)', pessoa: D.pessoa, dataInicial: '01/01/2020', dataFinal: t.hoje() });
        const txt = JSON.stringify(rel.registros || rel.linhas);
        t.confere('Venda 6896 listada', /\b6896\b/.test(txt), true);
        t.confere('Remessa 6892 não listada', /\b6892\b/.test(txt), false);
      } },
    { id: 'caso-11-devolucao-a-partir-de-transferencia-saida', titulo: 'Caso de Teste 11 - Registrar a devolução de embalagens a partir de uma nota fiscal de Transferência - Saída',
      origem: 'Caso de Teste 11 (risco) / Critério 4.1', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'Devolução de 1 embalagem da Transferência 659 salva sem erro; depois a nota não aparece mais. (Adaptado: nota com 1 embalagem.)',
      async executar(t) {
        const r = await P(t).registrar({ estabelecimento: D.filial, pessoa: D.ts.pessoa, notas: [{ numero: D.ts.numero, serie: '66' }], recebedor: D.recebedor, devolvidas: [{ serieNumero: '66/659', quantidade: 1 }] });
        t.confere('salvou sem erro', r.salvar.status, 'salvo');
        const a = await via(t, D.ts, D.ts.pessoa); t.confere('Transferência 659 não aparece mais', aparece(a, D.ts), false);
      } },
    // ADICIONADO — limites/negativos
    { id: 'adicionado-01-devolver-mais-que-o-pendente-e-barrado', titulo: 'ADICIONADO - Devolver mais embalagens do que o pendente da nota é barrado antes de gravar',
      origem: 'ADICIONADO (limite de quantidade)', telas: ['Devolução Embalagens Defensivos'],
      esperado: 'Remessa/EF 6891 tem 1 embalagem pendente; informar 2 não pode gravar nenhuma devolução para a nota (nada em DEVOLUCAO_EMBALAGEM_DEFENSIVO_NOTA_FISCAL_ITEM).',
      manual: 'regra de negócio pendente com a PO: o que deve acontecer ao informar devolvida (2) maior que a quantidade da nota (1). Observado: toast de atenção "As quantidades devolvidas estão divergentes da nota fiscal", salva com sucesso e grava devolvida 0 (devoluções 54 e 55 da nota 6891).',
    },
  ],
};
