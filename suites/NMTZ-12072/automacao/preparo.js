// Montagem do cenário da NMTZ-12072 (roda uma vez). node <skill>/motor/executar.js preparo.js --casos <id>
const fs = require('fs'); const path = require('path');
const ARQ = path.join(__dirname, 'ids.json');
const ler = () => { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) { return {}; } };
const gravar = (k, v) => { const o = ler(); o[k] = v; fs.writeFileSync(ARQ, JSON.stringify(o, null, 1)); };
const COT = [
  ['Dólar', '15/10/2026', 5.00], ['Dólar', '20/10/2026', 5.20], ['Dólar', '22/10/2026', 4.80], ['Dólar', '24/10/2026', 5.10],
  ['Dólar', '26/10/2026', 5.123456], ['Dólar', '27/10/2026', 5.00], ['Dólar', '30/10/2026', 5.30], ['Dólar', '02/11/2026', 5.50], ['Dólar', '03/11/2026', 4.50],
  ['Libra', '15/10/2026', 7.00], ['Libra', '02/11/2026', 7.05], ['Euro', '28/10/2026', 6.00], ['Euro', '02/11/2026', 6.00], ['Peso', '15/10/2026', 0.0035],
];
const P1 = { pessoa: 'ADOLFO DE MARTINS DE MENEZES NETO', pessoaId: 16 };
const P2 = { pessoa: 'TELMO JOSE CARGNELUTTI', pessoaId: 41 };
const D = { natureza: 'OUTROS RECEBIMENTOS', contaContabil: 'CLIENTES DIVERSOS', parcelamento: '30 DIAS', vencimento: '31/12/2026' };
// rótulo, pessoa, moeda, valorIndexado, emissão, cotação esperada
const TIT = {
  A: [P1, 'Dólar', 200, '15/10/2026', 5.00], B: [P1, 'Dólar', 200, '15/10/2026', 5.00], C: [P1, 'Dólar', 200, '15/10/2026', 5.00],
  E: [P1, 'Libra', 100, '15/10/2026', 7.00], B2: [P1, 'Dólar', 200, '15/10/2026', 5.00],
  F: [P2, 'Dólar', 200, '20/10/2026', 5.20], G: [P2, 'Dólar', 500, '12/10/2026', 6.00], H: [P2, 'Dólar', 200, '15/10/2026', 5.00],
  I: [P2, 'Dólar', 200, '15/10/2026', 5.00], Pe: [P2, 'Peso', 1000, '15/10/2026', 0.0035],
};
const BX = [ // id, rótulo, data, valor indexado (undefined = todo saldo)
  ['bxB1', 'B', '20/10/2026', 50], ['bxB2', 'B', '22/10/2026', 50], ['bxB21', 'B2', '20/10/2026', 50], ['bxB22', 'B2', '22/10/2026', 50],
  ['quitaC', 'C', '30/10/2026', undefined], ['bxF1', 'F', '24/10/2026', 100], ['bxF2', 'F', '27/10/2026', 100],
];
const COTDIA = { '20/10/2026': 5.2, '22/10/2026': 4.8, '24/10/2026': 5.1, '27/10/2026': 5.0, '30/10/2026': 5.3 };

module.exports = {
  tarefa: 'NMTZ-12072',
  titulo: 'Preparo do cenário — moeda indexadora no relatório Contas a Receber',
  at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' },
  dados: { D, P1, P2 },
  casos: [
    { id: 'cot1', titulo: 'Cotação Dólar 15/10', telas: ['Moeda diária'], async executar(t) {
      const [m, d, v] = COT[0]; const r = await t.passos.cadastros.moedaDiaria.cadastrarCotacao({ moeda: m, data: d, valor: v });
      t.guardar('r', r); t.confere(`${m} ${d}`, r.valor, v);
    } },
    { id: 'cotacoes', titulo: 'Cotações do cenário', telas: ['Moeda diária'], async executar(t) {
      for (const [m, d, v] of COT) {
        const r = await t.passos.cadastros.moedaDiaria.cadastrarCotacao({ moeda: m, data: d, valor: v });
        t.guardar(`${m} ${d}`, r); t.confere(`${m} ${d}${r.existente ? ' (já existia)' : ''}`, r.valor, v, { continuar: true });
      }
    } },
    { id: 'cotG', titulo: 'Cotação Dólar 12/10 = 6,00 (temporária para o título G)', telas: ['Moeda diária'], async executar(t) {
      const r = await t.passos.cadastros.moedaDiaria.cadastrarCotacao({ moeda: 'Dólar', data: '12/10/2026', valor: 6.00 });
      t.guardar('r', r); t.confere('Dólar 12/10', r.valor, 6.00);
    } },
    { id: 'editaG', titulo: 'Altera a cotação do Dólar de 12/10 de 6,00 para 5,10 (depois da emissão do G)', telas: ['Moeda diária'], async executar(t) {
      const r = await t.passos.cadastros.moedaDiaria.editarCotacao({ moeda: 'Dólar', data: '12/10/2026', valor: 5.10 });
      t.guardar('r', r); t.confere('Dólar 12/10 gravado', r.valor, 5.10);
    } },
    ...Object.entries(TIT).map(([tit, [pes, moeda, vi, em, cot]]) => ({
      id: 'tit' + tit, titulo: `Cria o título ${tit} (${pes.pessoaId}, ${moeda} ${vi} em ${em})`, telas: ['Lançamentos Financeiros'],
      async executar(t) {
        const r = await t.passos.financeiro.lancamentosFinanceiros.criarIndexadoComDuplicata({
          natureza: D.natureza, pessoa: pes.pessoa, pessoaId: pes.pessoaId, conta: D.contaContabil, data: em,
          moeda, dataCotacao: em, valorIndexado: vi, parcelamento: D.parcelamento, vencimento: D.vencimento });
        t.guardar('r', { tela: r.tela, eventos: r.eventos, errosApi: r.errosApi });
        t.confere('1 título', r.titulos.length, 1, { continuar: true });
        const x = r.titulos[0];
        gravar(tit, { id: x.ID_DOCUMENTO_FINANCEIRO, numero: x.NUMERO_DOCUMENTO, pessoa: pes.pessoa });
        t.guardar('titulo', x);
        t.confere('valor R$', Number(x.VALOR_DOCUMENTO_FINANCEIRO), Math.round(vi * cot * 100) / 100, { continuar: true });
        t.confere('valor indexado', Number(x.VALOR_DOCUMENTO_FINANCEIRO_INDEXADO), vi, { continuar: true });
        t.confere('cotação gravada', Number(x.VALOR_COTACAO), cot, { continuar: true });
        t.confere('vencimento', x.DATA_VENCIMENTO, '2026-12-31', { continuar: true });
        t.confere('emissão', x.DATA_DOCUMENTO, em.split('/').reverse().join('-'), { continuar: true });
        t.confere('filial', Number(x.ID_FILIAL), 1, { continuar: true });
      },
    })),
    { id: 'titD', titulo: 'Título D (R$ 500 sem moeda, P1)', telas: ['Lançamentos Financeiros'], async executar(t) {
      const r = await t.passos.financeiro.lancamentosFinanceiros.criarComDuplicata({
        natureza: D.natureza, pessoa: P1.pessoa, pessoaId: P1.pessoaId, contaContabil: D.contaContabil, valor: 500, data: '15/10/2026', parcelamento: D.parcelamento, vencs: [D.vencimento] });
      const x = r.titulos[0]; t.guardar('r', { eventos: r.eventos, errosApi: r.errosApi, acerto: r.acerto }); t.guardar('titulo', x);
      gravar('D', { id: x.id || x.ID_DOCUMENTO_FINANCEIRO, numero: x.numero || x.NUMERO_DOCUMENTO, pessoa: P1.pessoa });
      t.confere('1 título', r.titulos.length, 1, { continuar: true });
      t.confere('valor R$', Number(x.valor ?? x.VALOR_DOCUMENTO_FINANCEIRO), 500, { continuar: true });
    } },
    ...BX.map(([id, tit, dt, val]) => ({
      id, titulo: `Baixa em Dinheiro (por id) de ${val === undefined ? 'todo o saldo' : 'US$ ' + val} do título ${tit} em ${dt}`, telas: ['Baixa de Duplicatas'],
      async executar(t) {
        const ti = ler()[tit]; if (!ti) throw new Error('título ' + tit + ' sem registro em ids.json');
        const r = await t.passos.financeiro.acertoFinanceiroBaixa.baixarIndexadoPorId({ idDocumento: ti.id, pessoa: ti.pessoa, numeroDuplicata: ti.numero, dataBaixa: dt, dataCotacao: dt, valorIndexado: val });
        t.guardar('r', r);
        if (!r.baixas) throw new Error('não baixou: ' + (r.parou || '') + ' ' + (r.eventosBaixar || []).join(' | '));
        const b = r.baixas[0];
        t.guardar('resumo', { totalPago: r.totalPago, valorLiquido: r.valorLiquido, baixa: b });
        t.confere('1 baixa nova', r.baixas.length, 1, { continuar: true });
        if (val !== undefined) t.confere('indexado baixado', Number(b.VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO), val, { continuar: true });
        else t.confere('título quitado', r.titulo.STATUS, 'QUITADO', { continuar: true });
        t.confere('cotação da baixa', Number(b.VALOR_COTACAO), COTDIA[dt], { continuar: true });
      },
    })),
    { id: 'estornoB22', titulo: 'Estorna a baixa de 22/10 do B2', telas: ['Estorno'], async executar(t) {
      const ti = ler().B2; const r = await t.passos.financeiro.estorno.estornar({ pessoa: ti.pessoa, titulo: ti.numero, dataBaixa: '22/10/2026' });
      const bx = await t.banco.consultar('select ID_DOCUMENTO_FINANCEIRO_BAIXA, DATA_BAIXA, DATA_ESTORNO, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = ? order by 1', [ti.id]);
      t.guardar('r', r); t.guardar('baixas', bx);
      t.confere('22/10 estornada', bx.filter((x) => x.DATA_BAIXA === '2026-10-22' && x.DATA_ESTORNO).length, 1, { continuar: true });
      t.confere('20/10 ativa', bx.filter((x) => x.DATA_BAIXA === '2026-10-20' && !x.DATA_ESTORNO).length, 1, { continuar: true });
    } },
    { id: 'estornoC', titulo: 'Estorna a baixa 24636 do C (30/10)', telas: ['Estorno'], async executar(t) {
      const ti = ler().C; const r = await t.passos.financeiro.estorno.estornar({ pessoa: ti.pessoa, titulo: ti.numero, dataBaixa: '30/10/2026' });
      const bx = await t.banco.consultar('select ID_DOCUMENTO_FINANCEIRO_BAIXA, DATA_BAIXA, DATA_ESTORNO, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = ? order by 1', [ti.id]);
      const d = await t.banco.linha('select STATUS, VALOR_BAIXADO, VALOR_BAIXADO_INDEXADO, VARIACAO_CAMBIAL_POSITIVA from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO = ?', [ti.id]);
      t.guardar('r', r); t.guardar('baixas', bx); t.guardar('titulo', d);
      t.confere('24636 estornada', bx.filter((x) => x.ID_DOCUMENTO_FINANCEIRO_BAIXA === 24636 && x.DATA_ESTORNO).length, 1);
    } },
    { id: 'rebaixaC', titulo: 'Baixa o C de novo em 30/10 informando US$ 200,00', telas: ['Baixa de Duplicatas'], async executar(t) {
      const ti = ler().C;
      const r = await t.passos.financeiro.acertoFinanceiroBaixa.baixarIndexadoPorId({ idDocumento: ti.id, pessoa: ti.pessoa, numeroDuplicata: ti.numero, dataBaixa: '30/10/2026', dataCotacao: '30/10/2026', valorIndexado: 200 });
      t.guardar('r', r);
      if (!r.baixas) throw new Error('não baixou: ' + (r.parou || '') + ' ' + (r.eventosBaixar || []).join(' | '));
      const b = r.baixas[0]; t.guardar('resumo', { totalPago: r.totalPago, valorLiquido: r.valorLiquido, baixa: b });
      t.confere('indexado baixado', Number(b.VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO), 200, { continuar: true });
      t.confere('cotação', Number(b.VALOR_COTACAO), 5.3, { continuar: true });
    } },
    { id: 'rebaixaC2', titulo: 'Baixa o C de novo em 30/10 pela proposta (todo o saldo)', telas: ['Baixa de Duplicatas'], async executar(t) {
      const ti = ler().C;
      const r = await t.passos.financeiro.acertoFinanceiroBaixa.baixarIndexadoPorId({ idDocumento: ti.id, pessoa: ti.pessoa, numeroDuplicata: ti.numero, dataBaixa: '30/10/2026', dataCotacao: '30/10/2026' });
      t.guardar('r', r);
      if (!r.baixas) throw new Error('não baixou: ' + (r.parou || '') + ' ' + (r.eventosBaixar || []).join(' | '));
      const b = r.baixas[0]; t.guardar('resumo', { totalPago: r.totalPago, valorLiquido: r.valorLiquido, baixa: b });
      t.confere('indexado baixado', Number(b.VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO), 188.68, { continuar: true });
      t.confere('R$ baixado', Number(b.VALOR_DOCUMENTO_FINANCEIRO_BAIXADO), 1000, { continuar: true });
      t.confere('cotação', Number(b.VALOR_COTACAO), 5.3, { continuar: true });
      t.confere('título quitado', r.titulo.STATUS, 'QUITADO', { continuar: true });
    } },
    { id: 'olharBaixaH', titulo: 'Só preenche encargos do H (30/10), sem concluir', telas: ['Baixa de Duplicatas'], async executar(t) {
      const ti = ler().H; const r = await t.passos.financeiro.acertoFinanceiroBaixa.baixarIndexadoComEncargosPorId({ idDocumento: ti.id, pessoa: ti.pessoa, numeroDuplicata: ti.numero, dataBaixa: '30/10/2026', dataCotacao: '30/10/2026', multa: 10, juros: 10, desconto: 10, concluir: false });
      t.guardar('r', r); t.confere('leu grade', !!r.proposta, true);
    } },
    ...[['quitaH', 'H', { multa: 10, juros: 10, desconto: 10 }], ['quitaI', 'I', { desconto: 10 }]].map(([id, tit, enc]) => ({
      id, titulo: `Quita ${tit} em 30/10 com encargos ${JSON.stringify(enc)}`, telas: ['Baixa de Duplicatas'],
      async executar(t) {
        const ti = ler()[tit];
        const r = await t.passos.financeiro.acertoFinanceiroBaixa.baixarIndexadoComEncargosPorId({ idDocumento: ti.id, pessoa: ti.pessoa, numeroDuplicata: ti.numero, dataBaixa: '30/10/2026', dataCotacao: '30/10/2026', ...enc });
        t.guardar('r', r);
        if (!r.baixas) throw new Error('não baixou: ' + (r.parou || '') + ' ' + (r.eventosBaixar || []).join(' | '));
        const b = r.baixas[0];
        t.guardar('resumo', { totalPago: r.totalPago, valorLiquido: r.valorLiquido, baixa: b });
        t.confere('1 baixa nova', r.baixas.length, 1, { continuar: true });
        t.confere('cotação da baixa', Number(b.VALOR_COTACAO), 5.3, { continuar: true });
        t.confere('título quitado', r.titulo.STATUS, 'QUITADO', { continuar: true });
      },
    })),
  ],
};
