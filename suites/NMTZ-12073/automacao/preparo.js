// Montagem do cenário da NMTZ-12073 (roda uma vez; a suíte de testes só CONFERE o cenário).
// node <skill>/motor/executar.js preparo.js --casos cotacoes
const COT = [
  ['Dólar', '15/10/2026', 5.00], ['Dólar', '20/10/2026', 5.20], ['Dólar', '22/10/2026', 4.80], ['Dólar', '24/10/2026', 5.10],
  ['Dólar', '26/10/2026', 5.123456], ['Euro', '25/10/2026', 6.00], ['Libra', '15/10/2026', 7.10], ['Libra', '11/11/2026', 7.05],
];
const D = {
  pessoa: 'MOACIR ADAMCZESKI', pessoaId: 10, natureza: 'OUTROS RECEBIMENTOS', contaContabil: 'ANÁLISE DE SOLO',
  emissao: '15/10/2026', parcelamento: '31/12/2026',
};

module.exports = {
  tarefa: 'NMTZ-12073',
  titulo: 'Preparo do cenário — moeda indexadora no Gestão de Títulos a Receber',
  at: { url: 'https://erp-homologacao-nmtz-12073.viasoftcloud.com.br', base: 'AGROGARRA  24-09' },
  dados: D,
  casos: [
    {
      id: 'cot1', titulo: 'Cadastra a primeira cotação (Dólar 15/10)', telas: ['Moeda diária'],
      async executar(t) {
        const [m, d, v] = COT[0];
        const r = await t.passos.cadastros.moedaDiaria.cadastrarCotacao({ moeda: m, data: d, valor: v });
        t.guardar('r', r); t.confere(`${m} ${d}`, r.valor, v);
      },
    },
    {
      id: 'cotacoes', titulo: 'Cadastra as cotações do cenário (sem alterar as que já existem)', telas: ['Moeda diária'],
      async executar(t) {
        for (const [m, d, v] of COT) {
          const r = await t.passos.cadastros.moedaDiaria.cadastrarCotacao({ moeda: m, data: d, valor: v });
          t.guardar(`${m} ${d}`, r);
          t.confere(`${m} ${d}${r.existente ? ' (já existia)' : ''}`, r.valor, v, { continuar: true });
        }
      },
    },
    {
      id: 'titD', titulo: 'Cria o título D (lançamento SEM moeda, R$ 500,00)', telas: ['Lançamentos Financeiros'],
      async executar(t) {
        const r = await t.passos.financeiro.lancamentosFinanceiros.criarComDuplicata({
          natureza: D.natureza, pessoa: D.pessoa, pessoaId: D.pessoaId, contaContabil: D.contaContabil, valor: 500, data: D.emissao, parcelamento: D.parcelamento });
        const x = r.titulos[0];
        const m = await t.banco.linha('select count(*) n from DOCUMENTO_FINANCEIRO_MOEDA_INDEXADORA where ID_DOCUMENTO_FINANCEIRO = ?', [x.id]);
        t.guardar('r', { eventos: r.eventos, errosApi: r.errosApi, acerto: r.acerto }); t.guardar('id', x.id); t.guardar('numero', x.numero);
        t.confere('1 título', r.titulos.length, 1, { continuar: true });
        t.confere('valor R$', x.valor, 500, { continuar: true });
        t.confere('vencimento', x.vencimento, '2026-12-31', { continuar: true });
        t.confere('sem moeda indexadora', m.n, 0, { continuar: true });
      },
    },
    {
      id: 'olharBaixa', titulo: 'Só preenche a baixa de US$ 50 do B (sem concluir) para ver a proposta da tela', telas: ['Baixa de Duplicatas'],
      async executar(t) {
        const r = await t.passos.financeiro.acertoFinanceiroBaixa.baixarIndexado({ pessoa: D.pessoa, numeroDuplicata: process.env.DUP || '61-1/1',
          dataBaixa: process.env.DT || '20/10/2026', dataCotacao: process.env.DT || '20/10/2026', valorIndexado: Number(process.env.VAL || 50), concluir: false });
        t.guardar('r', r); t.confere('leu a grade', !!r.proposta, true);
      },
    },
    {
      id: 'olharRelatorio', titulo: 'Estreia dos passos do relatório (ler filtros, filtrar, PDF, CSV) — só leitura', telas: ['Gestão de Títulos a Receber'],
      async executar(t) {
        const g = t.passos.financeiro.gestaoTitulosReceber;
        const f0 = await g.lerFiltros({ reabrir: true });
        const r = await g.filtrarRelatorio({ emissao: ['01/10/2026', '11/11/2026'], pessoa: D.pessoa, moedas: ['Dólar', 'Libra'], dataCotacao: '11/11/2026', agrupamento: 'Pessoa', detalhar: true });
        const j = r.api.json || {};
        const pes = (j.pessoas || [])[0] || {};
        t.guardar('filtros', f0);
        t.guardar('estrutura', { topo: Object.keys(j), pessoa: Object.keys(pes), titulo: Object.keys((pes.duplicatas || [])[0] || {}), totalGeral: j.totalGeral, totalMoeda: j.totalMoeda, totalSituacao: j.totalSituacao });
        t.guardar('pessoaTotais', Object.fromEntries(Object.entries(pes).filter(([k]) => k !== 'duplicatas')));
        t.guardar('titulos', (pes.duplicatas || []).map((d) => [d.numeroDocumento, d.simboloMoeda, d.valorTotal, d.valorNaMoeda, d.cotacaoUtilizada, d.saldoIndexado, d.variacao]));
        const pdf = await g.baixarPdf({ nome: 'olhar.pdf' });
        const csv = await g.baixarCsv({ nome: 'olhar.csv' });
        t.guardar('pdf', { arquivo: pdf.arquivo, bytes: pdf.bytes, toasts: pdf.toasts, texto: (pdf.texto || '').slice(0, 1500) });
        t.guardar('csv', { arquivo: csv.arquivo, bytes: csv.bytes, toasts: csv.toasts, texto: (csv.texto || '').slice(0, 800) });
        t.guardar('filtrosDepois', await g.lerFiltros({ opcoesMoeda: false }));
        t.confere('API 200', r.api.status, 200, { continuar: true });
        t.confere('PDF baixado', !!pdf.arquivo, true, { continuar: true });
        t.confere('CSV baixado', !!csv.arquivo, true, { continuar: true });
      },
    },
    {
      id: 'olharTela', titulo: 'Filtra (Dólar e Libra, detalhar) e expande os títulos para ler a tela — só leitura', telas: ['Gestão de Títulos a Receber'],
      async executar(t) {
        const { p, tela } = t; const { limpo } = require(require('path').join(require('os').homedir(), '.claude/plugins/cache/filt-qa-auto/filt-qa-auto/0.5.5/skills/teste-automatizado-filt/passos/_comum'));
        const dt = process.env.DT || '11/11/2026'; const moedas = (process.env.MOEDAS || 'Dólar,Libra').split(',');
        await t.passos.financeiro.gestaoTitulosReceber.filtrarRelatorio({ emissao: ['01/10/2026', '12/11/2026'], pessoa: D.pessoa, moedas, dataCotacao: dt, agrupamento: 'Pessoa', detalhar: process.env.DET !== '0', reabrir: true });
        const botoes = (await p.locator('.adjust-container button:visible').allInnerTexts()).map(limpo).filter(Boolean);
        t.guardar('botoes', botoes.slice(0, 30));
        const exp = p.locator('.adjust-container').getByText(/Expandir todos/i).first();
        if (await exp.count()) { await exp.click(); await tela.pronto(p, 1000); }
        else { const tg = p.locator('.adjust-container [class*=toggler], .adjust-container .pi-chevron-right, .adjust-container .ph-caret-right'); for (let i = 0; i < Math.min(await tg.count(), 20); i++) { await tg.nth(i).click().catch(() => {}); await tela.pronto(p, 300); } }
        const tg2 = p.locator('.adjust-container .pi-chevron-right:visible, .adjust-container .ph-caret-right:visible');
        for (let i = 0; i < Math.min(await tg2.count(), 20); i++) { await tg2.first().click().catch(() => {}); await tela.pronto(p, 300); }
        t.guardar('texto', limpo(await p.locator('.adjust-container').first().innerText()).slice(0, 9000));
        t.confere('leu', true, true);
      },
    },
    ...[['bxB1', '61-1/1', '20/10/2026', 50], ['bxB2', '61-1/1', '22/10/2026', 50], ['bxB21', '64-1/1', '20/10/2026', 50], ['bxB22', '64-1/1', '22/10/2026', 50], ['quitaC', '62-1/1', '07/11/2026', undefined]]
      .map(([id, dup, dt, val]) => ({
        id, titulo: `Baixa em Dinheiro de ${val === undefined ? 'todo o saldo (proposta da tela)' : 'US$ ' + val} do título ${dup} em ${dt} (cotação do dia)`, telas: ['Baixa de Duplicatas'],
        async executar(t) {
          const r = await t.passos.financeiro.acertoFinanceiroBaixa.baixarIndexado({ pessoa: D.pessoa, numeroDuplicata: dup, dataBaixa: dt, dataCotacao: dt, valorIndexado: val });
          t.guardar('r', r);
          if (!r.baixas) throw new Error('não baixou: ' + (r.parou || '') + ' ' + (r.eventosBaixar || []).join(' | '));
          const b = r.baixas[0];
          t.confere('1 baixa nova', r.baixas.length, 1, { continuar: true });
          if (val !== undefined) t.confere('valor indexado baixado', Number(b.VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO), val, { continuar: true });
          else t.confere('título quitado', r.titulo.STATUS, 'QUITADO', { continuar: true });
          t.confere('cotação da baixa', Number(b.VALOR_COTACAO), { '20/10/2026': 5.2, '22/10/2026': 4.8, '07/11/2026': 5.3 }[dt], { continuar: true });
        },
      })),
    {
      id: 'estornoB22', titulo: 'Estorna a 2ª baixa (22/10) do título B2 64-1/1', telas: ['Estorno'],
      async executar(t) {
        const r = await t.passos.financeiro.estorno.estornar({ pessoa: D.pessoa, titulo: '64-1/1', dataBaixa: '22/10/2026' });
        const bx = await t.banco.consultar('select ID_DOCUMENTO_FINANCEIRO_BAIXA, DATA_BAIXA, DATA_ESTORNO, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = 33155 order by 1');
        t.guardar('r', r); t.guardar('baixas', bx);
        t.confere('baixa de 22/10 estornada', bx.filter((x) => x.DATA_BAIXA === '2026-10-22' && x.DATA_ESTORNO).length, 1, { continuar: true });
        t.confere('baixa de 20/10 ativa', bx.filter((x) => x.DATA_BAIXA === '2026-10-20' && !x.DATA_ESTORNO).length, 1, { continuar: true });
      },
    },
    ...['A', 'B', 'C', 'E', 'B2'].map((tit) => ({
      id: 'tit' + tit, titulo: `Cria o título ${tit} (lançamento indexado com duplicata)`, telas: ['Lançamentos Financeiros'],
      async executar(t) {
        const moeda = tit === 'E' ? 'Libra' : 'Dólar';
        const valorIndexado = tit === 'E' ? 100 : 200;
        const cot = tit === 'E' ? 7.10 : 5.00;
        const r = await t.passos.financeiro.lancamentosFinanceiros.criarIndexadoComDuplicata({
          natureza: D.natureza, pessoa: D.pessoa, pessoaId: D.pessoaId, conta: D.contaContabil, data: D.emissao,
          moeda, dataCotacao: D.emissao, valorIndexado, parcelamento: D.parcelamento });
        t.guardar('r', r);
        t.confere('1 título', r.titulos.length, 1, { continuar: true });
        const x = r.titulos[0];
        t.guardar('id', x.ID_DOCUMENTO_FINANCEIRO); t.guardar('numero', x.NUMERO_DOCUMENTO);
        t.confere('valor R$', x.VALOR_DOCUMENTO_FINANCEIRO, valorIndexado * cot, { continuar: true });
        t.confere('valor indexado', x.VALOR_DOCUMENTO_FINANCEIRO_INDEXADO, valorIndexado, { continuar: true });
        t.confere('cotação', x.VALOR_COTACAO, cot, { continuar: true });
        t.confere('vencimento', x.DATA_VENCIMENTO, '2026-12-31', { continuar: true });
        t.confere('emissão', x.DATA_DOCUMENTO, '2026-10-15', { continuar: true });
      },
    })),
  ],
};
