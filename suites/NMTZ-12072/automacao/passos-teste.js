const fs = require('fs');
const SAIDA = '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12072/automacao/explora-saida';
fs.mkdirSync(SAIDA, { recursive: true });
const g = (t) => t.passos.financeiro.relatorioContasReceber;
const J = (o) => JSON.stringify(o, null, 1);
module.exports = {
  tarefa: 'NMTZ-12072', titulo: 'rascunho dos passos do relatório Contas a Receber',
  at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' },
  dados: {},
  casos: [
    { id: 'a', titulo: 'lerFiltros tela recém aberta', telas: ['Contas a Receber'], async executar(t) {
      const f = await g(t).lerFiltros({ reabrir: true, opcoesMoeda: true });
      fs.writeFileSync(SAIDA + '/a-lerFiltros.json', J(f));
      t.guardar('f', { rotulos: f.rotulos, dc: f.dataCotacao, moeda: f.moedaIndexadora, opcoes: f.opcoesMoeda, agr: f.agrupamento });
      t.confere('leu', f.rotulos.length > 5, true);
    } },
    { id: 'b', titulo: 'filtrar P1', telas: ['Contas a Receber'], async executar(t) {
      const r = await g(t).filtrarRelatorio({ reabrir: true, emissao: ['01/10/2026', '31/10/2026'], pessoa: process.env.PESSOA || 'ADOLFO DE MARTINS', moedas: ['Dólar', 'Libra'], dataCotacao: '02/11/2026', agrupamento: 'Pessoa' });
      fs.writeFileSync(SAIDA + '/b-filtrar.json', J({ ...r, api: { ...r.api, json: undefined } }));
      if (r.api.json) fs.writeFileSync(SAIDA + '/b-api.json', J(r.api.json));
      fs.writeFileSync(SAIDA + '/b-pagina.html', await t.p.content());
      t.guardar('r', { status: r.api.status, toasts: r.toasts, dialogos: r.dialogos, aberto: r.filtroAberto, chamadas: r.chamadas, enviado: r.enviado && { dc: r.enviado.dataCotacao, moedas: r.enviado.moedaIndexadoraIdList, emissao: [r.enviado.dataEmissaoInicial, r.enviado.dataEmissaoFinal] }, texto: r.texto.slice(0, 600) });
      t.confere('api 200', r.api.status, 200);
    } },
    { id: 'tela', titulo: 'lerTela depois do filtro P1', telas: ['Contas a Receber'], async executar(t) {
      await g(t).filtrarRelatorio({ reabrir: true, emissao: ['01/10/2026', '31/10/2026'], pessoa: process.env.PESSOA || 'ADOLFO DE MARTINS', moedas: ['Dólar', 'Libra'], dataCotacao: '02/11/2026', agrupamento: 'Pessoa' });
      const r = await g(t).lerTela();
      fs.writeFileSync(SAIDA + '/tela-p1.json', J(r));
      t.guardar('docs', r.grupos.flatMap((x) => x.documentos.map((d) => [d.numero, d.moeda && d.moeda.saldoIndexado, d.moeda && d.moeda.variacao])));
      t.confere('leu docs', r.grupos[0].documentos.length > 0, true);
    } },
    { id: 'c', titulo: 'baixar PDF CSV XLS', telas: ['Contas a Receber'], async executar(t) {
      const dir = '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12072/exports';
      await g(t).filtrarRelatorio({ reabrir: true, emissao: ['01/10/2026', '31/10/2026'], pessoa: 'ADOLFO DE MARTINS', moedas: ['Dólar', 'Libra'], dataCotacao: '02/11/2026', agrupamento: 'Pessoa' });
      const pdf = await g(t).baixarPdf({ nome: 'teste-passo.pdf', pasta: dir });
      const csv = await g(t).baixarCsv({ nome: 'teste-passo.csv', pasta: dir });
      const xls = await g(t).baixarXls({ nome: 'teste-passo.xls', pasta: dir });
      fs.writeFileSync(SAIDA + '/c.json', J({ pdf: { ...pdf, textoPorPagina: undefined }, csv, xls }));
      t.guardar('r', { pdf: [pdf.arquivo, pdf.bytes, pdf.toasts, pdf.opcoes], csv: [csv.arquivo, csv.bytes, csv.toasts], xls: [xls.arquivo, xls.bytes, xls.toasts] });
      t.confere('baixou', !!pdf.arquivo && !!csv.arquivo && !!xls.arquivo, true);
    } },
    { id: 'd', titulo: 'filtrar sem moeda + lerTela', telas: ['Contas a Receber'], async executar(t) {
      const r = await g(t).filtrarRelatorio({ reabrir: true, emissao: ['01/10/2026', '31/10/2026'], pessoa: 'ADOLFO DE MARTINS', agrupamento: 'Pessoa' });
      const tela = await g(t).lerTela();
      fs.writeFileSync(SAIDA + '/d-sem-moeda.json', J({ filtrar: { ...r, api: { ...r.api, json: undefined } }, tela }));
      t.guardar('r', { status: r.api.status, enviado: r.enviado && r.enviado.dataCotacao, toasts: r.toasts, cab: tela.cabecalho, docs: tela.grupos.flatMap((x) => x.documentos.map((d) => [d.numero, d.moeda]))});
      t.confere('api 200', r.api.status, 200);
    } },
    { id: 'e', titulo: 'abrir pelo histórico da pessoa', telas: ['Pessoa'], async executar(t) {
      const r = await g(t).abrirPeloHistoricoDaPessoa({ pessoa: process.env.PESSOA_ID || '16' });
      fs.writeFileSync(SAIDA + '/e-historico.json', J(r));
      t.guardar('r', { url: r.url, novaAba: r.novaAba, dc: r.filtros && r.filtros.dataCotacao, chips: r.filtros && r.filtros.moedaChips });
      t.confere('abriu o relatório', /contas-a-receber/.test(r.url), true);
    } },
    { id: 'f', titulo: 'Contas a Pagar', telas: ['Contas a Pagar'], async executar(t) {
      const pg = t.passos.financeiro.relatorioContasPagar;
      const dir = '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12072/exports';
      const out = {};
      for (const agr of ['Pessoa', 'Data de Vencimento']) {
        const r = await pg.filtrarRelatorio({ reabrir: true, entrada: ['01/01/2025', '31/12/2026'], agrupamento: agr });
        const tela = await pg.lerTela();
        const pdf = await pg.baixarPdf({ nome: 'pagar-passo-' + agr.replace(/ /g, '') + '.pdf', pasta: dir });
        const csv = await pg.baixarCsv({ nome: 'pagar-passo-' + agr.replace(/ /g, '') + '.csv', pasta: dir });
        const xls = await pg.baixarXls({ nome: 'pagar-passo-' + agr.replace(/ /g, '') + '.xls', pasta: dir });
        out[agr] = { status: r.api.status, toasts: r.toasts, chamadas: r.chamadas, grupos: tela.cards.length, docs: tela.cards.reduce((a, x) => a + x.documentos.length, 0), paineis: tela.paineis, pdf: [pdf.bytes, pdf.toasts], csv: [csv.bytes], xls: [xls.bytes, xls.formato], abas: tela.abas };
        fs.writeFileSync(SAIDA + '/f-' + agr.replace(/ /g, '') + '.json', J({ r: { ...r, api: { ...r.api, json: undefined } }, tela, csv: csv.texto, xls: xls.texto }));
      }
      t.guardar('out', out);
      t.confere('api 200', out.Pessoa.status, 200);
    } },
    { id: 'tema', titulo: 'alternar tema', telas: ['Contas a Receber'], async executar(t) {
      await g(t).lerFiltros({ reabrir: true });
      t.guardar('diag', await t.p.evaluate(() => { const b = document.querySelector('.p-sidebar-close').getBoundingClientRect(); const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return JSON.stringify(b) + ' ' + (e ? e.tagName + '.' + String(e.className).slice(0, 80) : null); }));
      const a = await g(t).alternarTema({});
      const b = await g(t).alternarTema({});
      t.guardar('r', { a, b });
      t.confere('voltou', b.tema, a.antes.tema);
    } },
    { id: 'g', titulo: 'limpar + remover moeda + calendário', telas: ['Contas a Receber'], async executar(t) {
      await g(t).preencherFiltro({ reabrir: true, moedas: ['Dólar'], dataCotacaoCalendario: '02/11/2026' });
      const rm = await g(t).removerMoedaDoFiltro({ moeda: 'Dólar' });
      await g(t).preencherFiltro({ moedas: ['Libra'], dataCotacao: '03/11/2026' });
      const lp = await g(t).limparFiltros({});
      t.guardar('r', { removerDepois: { chips: rm.depois.moedaChips, dc: rm.depois.dataCotacao }, limpar: { antes: lp.antes, chips: lp.depois.moedaChips, dc: lp.depois.dataCotacao, agr: lp.depois.agrupamento } });
      t.confere('ok', true, true);
    } },
    { id: 'p2', titulo: 'filtrar P2 (pessoa 41) Dólar+Libra 02/11', telas: ['Contas a Receber'], async executar(t) {
      const r = await g(t).filtrarRelatorio({ reabrir: true, emissao: ['01/10/2026', '31/10/2026'], pessoa: 'TELMO JOSE', moedas: ['Dólar', 'Libra'], dataCotacao: '02/11/2026', agrupamento: 'Pessoa' });
      const tela = await g(t).lerTela();
      fs.writeFileSync(SAIDA + '/p2.json', J({ r: { ...r, api: { ...r.api, json: undefined } }, tela }));
      if (r.api.json) fs.writeFileSync(SAIDA + '/p2-api.json', J(r.api.json));
      t.guardar('r', { status: r.api.status, docs: tela.grupos.flatMap((x) => x.documentos.map((d) => [d.numero, d.situacao, d.moeda && [d.moeda.cotacaoEmissao, d.moeda.cotacaoRotulo, d.moeda.cotacaoUtilizada, d.moeda.variacao, d.moeda.saldoIndexado], d.baixas.map((b) => b.texto)])), totais: tela.totais });
      t.confere('api 200', r.api.status, 200);
    } },
    { id: 'pg', titulo: 'pagar lerTela expandido', telas: ['Contas a Pagar'], async executar(t) {
      const pg = t.passos.financeiro.relatorioContasPagar;
      await pg.filtrarRelatorio({ reabrir: true, entrada: ['01/03/2026', '31/03/2026'], agrupamento: 'Pessoa' });
      const tela = await pg.lerTela();
      fs.writeFileSync(SAIDA + '/pg.json', J(tela));
      t.guardar('r', { expandiu: tela.expandiu, cards: tela.cards.length, docs: tela.cards.reduce((a, x) => a + x.documentos.length, 0), ex: tela.cards[0] });
      t.confere('leu', tela.cards.length > 0, true);
    } },
  ],
};
