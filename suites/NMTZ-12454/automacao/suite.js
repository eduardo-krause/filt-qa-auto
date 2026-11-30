// NMTZ-12454 — CSV de Vendas por Representante: desconto das devoluções com o sinal do item.
const fs = require('fs');
const SKILL = '/home/ana_cherobim/.claude/plugins/cache/filt-qa-auto/filt-qa-auto/0.5.5/skills/teste-automatizado-filt';
const apoio = require(SKILL + '/passos/vendas/relatorio-venda-representante/_apoio.js');
const PASTA = '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12454/csv';
const ANTERIOR = '/home/ana_cherobim/.claude/historico-validacoes/NMTZ-12454/csv-anterior/Faturamento vendedores (1).csv';

const D = {
  filial: 'AGROGARRA CANOINHAS', de: '01/10/2026', ate: '31/10/2026',
  naturezas: ['Venda de Mercadorias', 'Remessa de Mercadoria para Entrega Futura'],   // o Jira chama a 2ª de "Remessa para Entrega Futura"
  totalTelaJira: 2877491.99,
  nfDevolucao: 50841, nfDescontoEsperado: -945.00, nfItemEsperado: -4335.00, nfContabilEsperado: -3390.00,
  nfSemDesconto: 50575,                       // devolução de 1 un sem desconto, Valor Total Item = Valor Contábil
  parcial: { venda: 51693, devolucao: 51694, vendedor: 'KARINA KUCHLER', data: '18/11/2026' },
  vendedores: ['KARINA KUCHLER', 'CACHOEIRA AGROPECUARIA E PARTICIPACOES LTDA'],
};
const cent = (v) => Math.round(v * 100);
const memo = {};
// gera o relatório (tela + CSV) uma vez por combinação; é só leitura
async function gerar(t, { considerar, vendedores, nome }) {
  const k = nome;
  if (memo[k]) return memo[k];
  const R = t.passos.vendas.relatorioVendaRepresentante;
  const f = await R.filtrarRelatorioVendaRepresentante({ estabelecimento: D.filial, dataInicial: D.de, dataFinal: D.ate, naturezas: D.naturezas, vendedores, considerarDevolucoes: considerar });
  t.confere('API do relatório respondeu 200', f.api.status, 200);
  const d = await R.baixarCsvRelatorioVendaRepresentante({ pasta: PASTA, nome: `${nome}.csv` });
  const l = await R.lerCsvRelatorioVendaRepresentante({ arquivo: d.arquivo });
  return (memo[k] = { f, d, l });
}
const tudo = (t) => gerar(t, { considerar: true, nome: 'devolucao-sim' });
const semDev = (t) => gerar(t, { considerar: false, nome: 'devolucao-nao' });
const nomeTela = (n) => (n === 'SEM_VENDEDOR' ? 'Sem Vendedor' : n);
const nota = (l, nf) => l.linhas.filter((x) => String(x['Numero Documento Nota Fiscal']) === String(nf));

module.exports = {
  tarefa: 'NMTZ-12454',
  titulo: 'Vendas por Representante: desconto das devoluções no CSV com o sinal do item',
  at: { url: 'https://erp-homologacao-nmtz-12454.viasoftcloud.com.br', base: 'AGROGARRA 180926' },
  dados: D,

  casos: [
    {
      id: 'caso-01-devolucao-nf-50841-desconto-negativo',
      titulo: 'Caso de Teste 01 - Exportar o Valor Total Desconto Item com o mesmo sinal do item nas notas de devolução',
      origem: 'Caso de Teste 01 / Critério 4.1',
      telas: ['Vendas por Representante'],
      esperado: 'NF 50841 (Devolucao=S): Valor Total Item -4.335,00, Valor Total Desconto Item -945,00, item − desconto = -3.390,00 = Valor Contabil Nota; Valor Nota e Valor Contabil Nota negativos; nenhuma devolução com desconto positivo.',
      async executar(t) {
        const { l } = await tudo(t);
        const ls = nota(l, D.nfDevolucao);
        t.confere('NF 50841 tem 1 linha no CSV', ls.length, 1);
        const x = ls[0];
        t.confere('Devolucao = S', x.Devolucao, 'S');
        t.confere('Valor Total Item', x['Valor Total Item'], D.nfItemEsperado);
        t.confere('Valor Total Desconto Item = -945,00', x['Valor Total Desconto Item'], D.nfDescontoEsperado);
        t.confere('item − desconto = -3.390,00', (cent(x['Valor Total Item']) - cent(x['Valor Total Desconto Item'])) / 100, D.nfContabilEsperado);
        t.confere('item − desconto = Valor Contabil Nota', (cent(x['Valor Total Item']) - cent(x['Valor Total Desconto Item'])) / 100, x['Valor Contabil Nota']);
        t.confere('Valor Nota negativo', x['Valor Nota'] < 0, true);
        t.confere('Valor Contabil Nota negativo', x['Valor Contabil Nota'] < 0, true);
        const dev = l.linhas.filter((y) => y.Devolucao === 'S');
        t.confere('devoluções com desconto positivo no CSV todo', dev.filter((y) => y['Valor Total Desconto Item'] > 0).length, 0);
      },
    },
    {
      id: 'caso-02-total-csv-fecha-com-total-da-tela',
      titulo: 'Caso de Teste 02 - Fechar o total do CSV com o total apresentado na tela',
      origem: 'Caso de Teste 02 / Critério 4.1',
      telas: ['Vendas por Representante'],
      esperado: 'Total da Filial na tela R$ 2.877.491,99 e soma de (Valor Total Item − Valor Total Desconto Item) do CSV = 2.877.491,99, com no máximo R$ 0,01 de diferença.',
      async executar(t) {
        const { f, l } = await tudo(t);
        t.confere('Total da Filial na tela (Jira: 2.877.491,99)', f.tela.totalFilial.valorTotal, D.totalTelaJira);
        const csv = l.totais.itemMenosDesconto;   // já em reais
        t.anotar(`CSV ${csv.toFixed(2)} × tela ${f.tela.totalFilial.valorTotal.toFixed(2)}`);
        t.confere('soma do CSV até R$ 0,01 do total do Jira', Math.abs(cent(csv) - cent(D.totalTelaJira)) <= 1, true);
        t.confere('soma do CSV até R$ 0,01 do total da tela', Math.abs(cent(csv) - cent(f.tela.totalFilial.valorTotal)) <= 1, true);
        t.confere('linhas do CSV (621 notas no Jira)', new Set(l.linhas.map((x) => x['Numero Documento Nota Fiscal'])).size, 621, { continuar: true });
      },
    },
    {
      id: 'caso-03-total-por-vendedor-csv-fecha-com-tela',
      titulo: 'Caso de Teste 03 - Fechar o total de cada vendedor do CSV com o total da tela',
      origem: 'Caso de Teste 03 / Critério 4.1 (conferir por vendedor)',
      telas: ['Vendas por Representante'],
      esperado: 'Para cada vendedor (inclusive Karina Kuchler e Cachoeira Agropecuária) a soma item − desconto do CSV é igual ao Valor Total da tela, com no máximo R$ 0,01 de arredondamento.',
      async executar(t) {
        const { f, l } = await tudo(t);
        const tela = f.tela.vendedores; const csv = l.totais.porVendedor;
        const nomesCsv = Object.keys(csv).map(nomeTela);
        t.confere('mesmos vendedores na tela e no CSV', Object.keys(tela).sort(), nomesCsv.sort());
        for (const [n, v] of Object.entries(csv)) {
          const vt = tela[nomeTela(n)];
          const dif = Math.abs(cent(v) - cent(vt));
          t.confere(`${nomeTela(n)}: CSV ${v.toFixed(2)} × tela ${vt.toFixed(2)} (dif ${dif} centavo)`, dif <= 1, true, { continuar: true });
          if (dif) t.anotar(`arredondamento de ${dif} centavo em ${nomeTela(n)}`);
        }
        for (const n of D.vendedores) t.confere(`${n} na tela`, tela[n] !== undefined, true, { continuar: true });
      },
    },
    {
      id: 'caso-04-vendas-sem-alteracao-desconto-positivo',
      titulo: 'Caso de Teste 04 - Manter o desconto positivo nas notas de venda do CSV',
      origem: 'Caso de Teste 04 / Critério 4.1 (vendas Devolucao = N sem alteração) / Plano caso 2',
      telas: ['Vendas por Representante'],
      esperado: 'As linhas com Devolucao = N do CSV novo têm os mesmos valores das do CSV anexado à tarefa (anterior à correção) e o Valor Total Desconto Item continua positivo ou zero.',
      async executar(t) {
        const { l } = await tudo(t);
        const ant = apoio.lerCsv(ANTERIOR);
        const cols = ['Numero Documento Nota Fiscal', 'Data Emissao Nota', 'Valor Nota', 'Valor Desconto Nota', 'Valor Contabil Nota', 'Natureza Operacao Nota', 'Devolucao', 'Codigo Item', 'Valor Unitario Item', 'Quantidade Item', 'Valor Total Item', 'Valor Total Desconto Item'];
        const chave = (x) => cols.map((c) => String(x[c])).join('|');
        const vend = (ls) => Object.fromEntries(ls.filter((x) => x.Devolucao === 'N').map((x) => [x['Numero Documento Nota Fiscal'], x.Nome]));
        const va = vend(ant.linhas); const vn = vend(l.linhas);
        const outros = Object.keys(va).filter((nf) => va[nf] !== vn[nf]);
        if (outros.length) t.anotar('vendedor diferente do CSV do Jira (valores iguais): ' + outros.map((nf) => `NF ${nf}: ${va[nf]} → ${vn[nf]}`).join('; '));
        const a = ant.linhas.filter((x) => x.Devolucao === 'N').map(chave).sort();
        const n = l.linhas.filter((x) => x.Devolucao === 'N').map(chave).sort();
        t.confere('quantidade de linhas de venda', n.length, a.length);
        const dif = n.filter((x, i) => x !== a[i]);
        t.confere('linhas de venda diferentes do CSV anterior', dif.length, 0);
        if (dif.length) t.anotar('primeira diferença: ' + dif[0] + ' × ' + a[n.indexOf(dif[0])]);
        const vendas = l.linhas.filter((x) => x.Devolucao === 'N');
        t.confere('vendas com desconto negativo', vendas.filter((x) => x['Valor Total Desconto Item'] < 0).length, 0);
        t.confere('vendas com desconto positivo existem', vendas.some((x) => x['Valor Total Desconto Item'] > 0), true);
      },
    },
    {
      id: 'caso-05-sem-considerar-devolucoes-nenhuma-linha-devolucao',
      titulo: 'Caso de Teste 05 - Exportar o CSV sem devoluções com a opção considerar devoluções desmarcada',
      origem: 'Caso de Teste 05 / Plano caso 2',
      telas: ['Vendas por Representante'],
      esperado: 'Nenhuma linha com Devolucao = S e a soma item − desconto do CSV é igual ao Valor Total da tela (até R$ 0,01).',
      async executar(t) {
        const { f, l } = await semDev(t);
        t.confere('linhas com Devolucao = S', l.linhas.filter((x) => x.Devolucao === 'S').length, 0);
        const csv = l.totais.itemMenosDesconto;
        t.anotar(`CSV ${csv.toFixed(2)} × tela ${f.tela.totalFilial.valorTotal.toFixed(2)}`);
        t.confere('soma do CSV até R$ 0,01 do total da tela', Math.abs(cent(csv) - cent(f.tela.totalFilial.valorTotal)) <= 1, true);
      },
    },
    {
      id: 'caso-06-devolucao-sem-desconto-nf-50575-zero-sem-sinal',
      titulo: 'Caso de Teste 06 - Exportar a devolução de item sem desconto com o campo de desconto zerado',
      origem: 'Caso de Teste 06 / Plano caso 3',
      telas: ['Vendas por Representante'],
      esperado: 'NF 50575 (devolução de 1 un sem desconto): Valor Total Desconto Item "0,00" sem sinal de menos; Quantidade Item e Valor Total Item negativos; Valor Total Item = Valor Contabil Nota; total do CSV bate com a tela.',
      async executar(t) {
        const { f, d, l } = await tudo(t);
        const ls = nota(l, D.nfSemDesconto);
        t.confere('NF 50575 tem 1 linha', ls.length, 1);
        const x = ls[0];
        const bruta = fs.readFileSync(d.arquivo, 'utf8').split(/\r?\n/).find((s) => s.includes(`;${D.nfSemDesconto};`));
        t.confere('texto do Valor Total Desconto Item no arquivo', bruta.trim().replace(/;$/, '').split(';').pop(), '0,00');
        t.confere('Quantidade Item negativa', x['Quantidade Item'] < 0, true);
        t.confere('Valor Total Item negativo', x['Valor Total Item'] < 0, true);
        t.confere('Valor Total Item = Valor Contabil Nota', x['Valor Total Item'], x['Valor Contabil Nota']);
        const sem = l.linhas.filter((y) => y.Devolucao === 'S' && y['Valor Total Desconto Item'] === 0);
        t.confere('devoluções sem desconto (todas) com texto "0,00" e sem "-0,00"', fs.readFileSync(d.arquivo, 'utf8').includes('-0,00'), false);
        t.anotar(`${sem.length} linhas de devolução sem desconto no CSV`);
        t.confere('soma do CSV até R$ 0,01 do total da tela', Math.abs(cent(l.totais.itemMenosDesconto) - cent(f.tela.totalFilial.valorTotal)) <= 1, true);
      },
    },
    {
      id: 'caso-07-devolucao-parcial-10-un-devolve-4-desconto-proporcional',
      titulo: 'Caso de Teste 07 - Exportar a devolução parcial de item com desconto proporcional à quantidade devolvida',
      origem: 'Caso de Teste 07 / Plano caso 4',
      telas: ['Vendas por Representante', 'Nota Fiscal'],
      esperado: 'Venda 10 × 100,00 com 10%: Quantidade 10, Valor Total Item 1.000,00, desconto 100,00. Devolução de 4: Quantidade -4, Valor Total Item -400,00, desconto -40,00. Soma das duas linhas 540,00; total do vendedor no CSV = tela.',
      async executar(t) {
        // Notas emitidas pela tela neste AT (passos fiscal/nota-fiscal vendaComDescontoNoItem e devolucaoParcial): venda 51693, devolução 51694, vendedor KARINA KUCHLER, 18/11/2026
        const V = D.parcial;
        const bd = await t.banco.consultar('SELECT n.NUMERO_DOCUMENTO nf, n.ENTRADA_SAIDA es, i.QUANTIDADE_COMERCIAL q, i.VALOR_UNITARIO_COMERCIAL vu, i.VALOR_DESCONTO d, i.VALOR_CONTABIL vc FROM NOTA_FISCAL n JOIN NOTA_FISCAL_ITEM i ON i.ID_NOTA_FISCAL = n.ID_NOTA_FISCAL WHERE n.NUMERO_DOCUMENTO IN (?, ?) AND n.DATA_EMISSAO >= ? ORDER BY n.NUMERO_DOCUMENTO', [V.venda, V.devolucao, '2026-11-18']);
        t.confere('banco: venda 10 × 100,00 com 10,00 de desconto unitário', [Number(bd[0].q), Number(bd[0].vu), Number(bd[0].d), Number(bd[0].vc)], [10, 100, 10, 900]);
        t.confere('banco: devolução de 4 un com o desconto unitário copiado da venda', [bd[1].es, Number(bd[1].q), Number(bd[1].d), Number(bd[1].vc)], ['E', 4, 10, 360]);
        const R = t.passos.vendas.relatorioVendaRepresentante;
        const f = await R.filtrarRelatorioVendaRepresentante({ estabelecimento: D.filial, dataInicial: V.data, dataFinal: V.data, naturezas: D.naturezas, vendedores: [V.vendedor], considerarDevolucoes: true });
        t.confere('API do relatório respondeu 200', f.api.status, 200);
        const d = await R.baixarCsvRelatorioVendaRepresentante({ pasta: PASTA, nome: 'devolucao-parcial.csv' });
        const l = await R.lerCsvRelatorioVendaRepresentante({ arquivo: d.arquivo });
        const v = nota(l, V.venda); const dv = nota(l, V.devolucao);
        t.confere('venda: 1 linha, Devolucao = N', [v.length, v[0] && v[0].Devolucao], [1, 'N']);
        t.confere('devolução: 1 linha, Devolucao = S', [dv.length, dv[0] && dv[0].Devolucao], [1, 'S']);
        t.confere('venda: Quantidade 10, Valor Total Item 1.000,00, desconto 100,00', [v[0]['Quantidade Item'], v[0]['Valor Total Item'], v[0]['Valor Total Desconto Item']], [10, 1000, 100]);
        t.confere('devolução: Quantidade -4, Valor Total Item -400,00, desconto -40,00', [dv[0]['Quantidade Item'], dv[0]['Valor Total Item'], dv[0]['Valor Total Desconto Item']], [-4, -400, -40]);
        const liq = [v[0], dv[0]].reduce((s, x) => s + cent(x['Valor Total Item']) - cent(x['Valor Total Desconto Item']), 0);
        t.confere('item − desconto das duas linhas = 540,00', liq / 100, 540);
        const totV = Object.entries(l.totais.porVendedor).find(([n]) => n === V.vendedor);
        t.confere('total do vendedor no CSV até R$ 0,01 da tela', Math.abs(cent(totV[1]) - cent(f.tela.vendedores[V.vendedor])) <= 1, true);
        t.anotar(`vendedor ${V.vendedor}: CSV ${totV[1].toFixed(2)} × tela ${f.tela.vendedores[V.vendedor].toFixed(2)}`);
      },
    },

    // ===== ADICIONADO — limites e vizinhos =====
    {
      id: 'adicionado-01-cada-nota-de-devolucao-fecha-com-valor-contabil',
      titulo: 'Adicionado - Em cada nota de devolução, a soma item − desconto de seus itens é igual ao Valor Contabil Nota',
      origem: 'ADICIONADO — critério do Plano de Testes caso 1 em todas as devoluções (inclusive nota com 4 itens, 51067, e devolução de entrega futura sem vendedor, 50717)',
      telas: ['Vendas por Representante'],
      esperado: 'Para as 17 notas Devolucao = S: soma de (Valor Total Item − Valor Total Desconto Item) dos itens = Valor Contabil Nota; Valor Nota e Valor Contabil negativos; desconto de cada item com o mesmo sinal do item (nunca positivo).',
      async executar(t) {
        const { l } = await tudo(t);
        const dev = l.linhas.filter((x) => x.Devolucao === 'S');
        const nfs = [...new Set(dev.map((x) => x['Numero Documento Nota Fiscal']))];
        t.confere('notas de devolução no CSV (Jira: 17 no CSV anterior)', nfs.length, 17);
        const ruins = [];
        for (const nf of nfs) {
          const its = dev.filter((x) => x['Numero Documento Nota Fiscal'] === nf);
          const soma = its.reduce((s, x) => s + cent(x['Valor Total Item']) - cent(x['Valor Total Desconto Item']), 0);
          if (Math.abs(soma - cent(its[0]['Valor Contabil Nota'])) > 1) ruins.push(`${nf}: itens ${soma / 100} × contábil ${its[0]['Valor Contabil Nota']}`);
        }
        t.confere('notas que não fecham com o Valor Contabil Nota', ruins, []);
        t.confere('itens de devolução com desconto positivo', dev.filter((x) => x['Valor Total Desconto Item'] > 0).length, 0);
        t.confere('devoluções com Valor Nota ≥ 0', dev.filter((x) => x['Valor Nota'] >= 0).length, 0);
        const it51067 = nota(l, 51067);
        t.confere('NF 51067 tem 4 itens, todos com desconto negativo', it51067.filter((x) => x['Valor Total Desconto Item'] < 0).length, 4);
        t.confere('NF 50717 (entrega futura, sem vendedor) desconto zero', nota(l, 50717)[0]['Valor Total Desconto Item'], 0);
      },
    },
    {
      id: 'adicionado-02-colunas-de-desconto-da-nota-e-custo-nao-mudam',
      titulo: 'Adicionado - Valor Desconto Nota e as demais colunas das devoluções ficam como antes (sem regressão)',
      origem: 'ADICIONADO — Observação do Plano de Testes (Valor Desconto Nota e Valor Total Custo Venda Item continuam positivas)',
      telas: ['Vendas por Representante'],
      esperado: 'Nas devoluções, todas as colunas do CSV anterior (exceto Valor Total Desconto Item) têm o mesmo valor do CSV novo; só o desconto do item muda de positivo para negativo.',
      async executar(t) {
        const { l } = await tudo(t);
        const ant = apoio.lerCsv(ANTERIOR);
        const cols = ['Codigo Vendedor', 'Nome', 'Numero Documento Nota Fiscal', 'Valor Nota', 'Valor Desconto Nota', 'Valor Contabil Nota', 'Natureza Operacao Nota', 'Codigo Item', 'Valor Unitario Item', 'Quantidade Item', 'Valor Total Item'];
        const chave = (x) => cols.map((c) => String(x[c])).join('|');
        const a = ant.linhas.filter((x) => x.Devolucao === 'S').map((x) => chave(x) + '|' + Math.abs(x['Valor Total Desconto Item'])).sort();
        const n = l.linhas.filter((x) => x.Devolucao === 'S').map((x) => chave(x) + '|' + Math.abs(x['Valor Total Desconto Item'])).sort();
        t.confere('quantidade de linhas de devolução', n.length, a.length);
        t.confere('linhas de devolução diferentes (fora o sinal do desconto)', n.filter((x, i) => x !== a[i]).length, 0);
        const dev = l.linhas.filter((x) => x.Devolucao === 'S');
        const dn = dev.filter((x) => x['Valor Desconto Nota'] < 0);
        t.confere('Valor Desconto Nota negativo em devolução (esperado: continua positivo)', dn.length, 0, { continuar: true });
      },
    },
    {
      id: 'adicionado-03-filtro-por-vendedor-com-devolucao-csv-fecha-com-tela',
      titulo: 'Adicionado - Filtrando só um vendedor com devolução, o CSV continua fechando com a tela',
      origem: 'ADICIONADO — limite: filtro de vendedor + considerar devoluções (Karina Kuchler, NF 51067 e 51159)',
      telas: ['Vendas por Representante'],
      esperado: 'Só Karina Kuchler no relatório e no CSV; soma item − desconto do CSV = Valor Total da tela (R$ 337.641,47), com desconto das devoluções negativo.',
      async executar(t) {
        const { f, l } = await gerar(t, { considerar: true, vendedores: ['KARINA KUCHLER'], nome: 'devolucao-sim-karina' });
        t.confere('vendedores no CSV', Object.keys(l.totais.porVendedor), ['KARINA KUCHLER']);
        t.confere('vendedores na tela', Object.keys(f.tela.vendedores), ['KARINA KUCHLER']);
        t.confere('CSV da Karina até R$ 0,01 da tela', Math.abs(cent(l.totais.itemMenosDesconto) - cent(f.tela.vendedores['KARINA KUCHLER'])) <= 1, true);
        t.confere('tela da Karina (mesmo valor do filtro geral)', f.tela.vendedores['KARINA KUCHLER'], 337641.47);
        t.confere('devoluções da Karina com desconto positivo', l.linhas.filter((x) => x.Devolucao === 'S' && x['Valor Total Desconto Item'] > 0).length, 0);
        t.confere('devoluções da Karina no CSV', new Set(l.linhas.filter((x) => x.Devolucao === 'S').map((x) => x['Numero Documento Nota Fiscal'])).size, 2);
      },
    },
  ],
};
