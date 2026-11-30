// NMTZ-12072 — Moeda indexadora no relatório Contas a Receber (e Contas a Pagar sem alteração).
// Especificação: plano-casos.md · cenário gravado pela tela (preparo.js): cenario.md / ids.json.
// preparar(t) só CONFERE o cenário no banco; não cria nada. O esperado de cada documento é calculado do BANCO pelas fórmulas do Jira 3.4
// e comparado também com os números fixos do plano (PLANO). Onde os dois divergem (C/H/I quitados pela proposta da Baixa) as duas conferências aparecem.
//   node <skill>/motor/executar.js suite.js --listar
//   node <skill>/motor/executar.js suite.js --casos caso-09-saldo-indexado-g-cotacao-c1-c2
const fs = require('fs');
const path = require('path');
const os = require('os');
const ids = require('./ids.json');

const PLUGIN = path.join(os.homedir(), '.claude/plugins/cache/filt-qa-auto/filt-qa-auto/0.5.5/skills/teste-automatizado-filt');
const EXPORTS = path.join(os.homedir(), '.claude/historico-validacoes/NMTZ-12072/exports');
fs.mkdirSync(EXPORTS, { recursive: true });

const D = {
  emissao: ['01/10/2026', '31/10/2026'], c1: '02/11/2026', c2: '03/11/2026', filialId: 1, filialNumero: 'Filial: 1000',
  p1: { id: 16, busca: 'ADOLFO DE MARTINS', nome: 'ADOLFO DE MARTINS DE MENEZES NETO' },
  p2: { id: 41, busca: 'TELMO JOSE', nome: 'TELMO JOSE CARGNELUTTI' },
  // documentos do cenário (DOCUMENTO_FINANCEIRO, DUPLICATA, filial 1): moeda 1 Dólar, 3 Euro, 4 Peso, 5 Libra
  tit: {
    A: { id: ids.A.id, numero: '1-1/1', pessoa: 16, valor: 1000, indexado: 200, moeda: 1, cot: 5.0, emis: '2026-10-15', status: 'PENDENTE' },
    B: { id: ids.B.id, numero: '2-1/1', pessoa: 16, valor: 1000, indexado: 200, moeda: 1, cot: 5.0, emis: '2026-10-15', status: 'PENDENTE' },
    C: { id: ids.C.id, numero: '3-1/1', pessoa: 16, valor: 1000, indexado: 200, moeda: 1, cot: 5.0, emis: '2026-10-15', status: 'QUITADO' },
    E: { id: ids.E.id, numero: '4-1/1', pessoa: 16, valor: 700, indexado: 100, moeda: 5, cot: 7.0, emis: '2026-10-15', status: 'PENDENTE' },
    B2: { id: ids.B2.id, numero: '5-1/1', pessoa: 16, valor: 1000, indexado: 200, moeda: 1, cot: 5.0, emis: '2026-10-15', status: 'PENDENTE' },
    D: { id: ids.D.id, numero: '6-1/1', pessoa: 16, valor: 500, indexado: 0, moeda: null, cot: null, emis: '2026-10-15', status: 'PENDENTE' },
    F: { id: ids.F.id, numero: '7-1/1', pessoa: 41, valor: 1040, indexado: 200, moeda: 1, cot: 5.2, emis: '2026-10-20', status: 'PENDENTE' },
    G: { id: ids.G.id, numero: '8-1/1', pessoa: 41, valor: 3000, indexado: 500, moeda: 1, cot: 6.0, emis: '2026-10-12', status: 'PENDENTE' },
    H: { id: ids.H.id, numero: '9-1/1', pessoa: 41, valor: 1000, indexado: 200, moeda: 1, cot: 5.0, emis: '2026-10-15', status: 'QUITADO' },
    I: { id: ids.I.id, numero: '10-1/1', pessoa: 41, valor: 1000, indexado: 200, moeda: 1, cot: 5.0, emis: '2026-10-15', status: 'QUITADO' },
    Pe: { id: ids.Pe.id, numero: '11-1/1', pessoa: 41, valor: 3.5, indexado: 1000, moeda: 4, cot: 0.0035, emis: '2026-10-15', status: 'PENDENTE' },
  },
  // cotações cadastradas (MOEDA_DIARIA): [moeda, data, valor]
  cotacoes: [
    [1, '2026-10-12', 5.10], [1, '2026-10-15', 5.00], [1, '2026-10-20', 5.20], [1, '2026-10-22', 4.80], [1, '2026-10-24', 5.10], [1, '2026-10-26', 5.123456],
    [1, '2026-10-27', 5.00], [1, '2026-10-30', 5.30], [1, '2026-11-02', 5.50], [1, '2026-11-03', 4.50],
    [5, '2026-10-15', 7.00], [5, '2026-11-02', 7.05], [3, '2026-10-28', 6.00], [3, '2026-11-02', 6.00], [4, '2026-10-15', 0.0035],
  ],
  // datas SEM cotação (usadas no caso 6 e A03): [moeda, data]
  semCotacao: [[5, '2026-10-24'], [1, '2026-10-28'], [5, '2026-10-28'], [1, '2026-10-31'], [5, '2026-11-03']],
  // números fixos do plano (@C1 e @C2): [saldoIndexado, variação]
  plano: {
    c1: { A: [1100, 100], B: [550, 50], C: [0, 60], E: [705, 5], B2: [825, 85], F: [0, -30], G: [2750, -250] },
    c2: { A: [900, -100], B: [450, -50], B2: [675, -65], G: [2250, -750], C: [0, 60], F: [0, -30] },
  },
  csvCabecalhoSemMoeda: 'Filial;Codigo Pessoa;Pessoa;Data de Emissao;Data de Vencimento;Data de Pagamento;Status;Documento;Dias Vencidos;Valor Duplicata;Acrescimo Recebido;Desconto Concedido;Valor Recebido;Multa + Juros;Desconto Pontualidade;Desconto Antecipacao;Saldo Corrigido;Situacao',
  colunasTela: ['Dias Vencidos', 'Valor Duplicata', 'Acréscimo Recebido', 'Desconto Concedido', 'Valor Recebido', 'Multa+Juros', 'Desconto Pontualidade', 'Desconto Antecipação', 'Saldo Corrigido', 'Situação'],
};

// ---------- ajudantes: formato e números ----------
const R = (t) => t.passos.financeiro.relatorioContasReceber;
const PG = (t) => t.passos.financeiro.relatorioContasPagar;
const iso = (d) => d.split('/').reverse().join('-');
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const br = (n, casas = 2) => { const [i, f] = Math.abs(n).toFixed(casas).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + f; };
const rs = (n) => 'R$ ' + br(n);
const rsVar = (n) => (r2(n) > 0 ? '+ R$ ' + br(n) : r2(n) < 0 ? '- R$ ' + br(n) : 'R$ 0,00');
const N = (x) => (x === null || x === undefined || Number.isNaN(x) ? NaN : x); // null não pode virar 0 na conferência
const norm = (s) => String(s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const numBR = (s) => {
  s = String(s === undefined || s === null ? '' : s).trim().replace(/[^\d,.\-+]/g, '');
  if (!s) return null;
  if (s.includes(',')) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ''));
  return Number(s);
};
const nomesDe = (j) => [...new Set(j.map((d) => d.numero))];
const ordenado = (nums) => [...nums].sort((a, b) => parseInt(a) - parseInt(b)).join(',');

// ---------- ajudantes: banco ----------
async function cotacao(t, moeda, dataIso) {
  const v = await t.banco.valor('select VALOR_COTACAO from MOEDA_DIARIA where ID_MOEDA = ? and DATA_COTACAO = ? order by ID_MOEDA_DIARIA desc limit 1', [moeda, dataIso]);
  return v === null ? null : Number(v);
}
// Esperado de um documento pelas fórmulas do Jira 3.4, lendo o BANCO (baixas não estornadas; posição = só baixas até a data).
// saldoNaMoeda = valorNaMoeda − Σ indexado baixado · saldoIndexado = saldoNaMoeda × cotação da Data de Cotação (0 se quitado)
// recebidoConvertido = Σ indexado baixado × cotação do dia da baixa · variação = recebidoConvertido + saldoIndexado − valorDuplicata
async function esperado(t, k, dataCot, { posicao } = {}) {
  const x = D.tit[k];
  const d = await t.banco.linha(`select d.VALOR_DOCUMENTO_FINANCEIRO v, d.VALOR_DOCUMENTO_FINANCEIRO_INDEXADO vi, m.ID_MOEDA moeda, m.VALOR_COTACAO cot
    from DOCUMENTO_FINANCEIRO d left join DOCUMENTO_FINANCEIRO_MOEDA_INDEXADORA m on m.ID_DOCUMENTO_FINANCEIRO = d.ID_DOCUMENTO_FINANCEIRO
    where d.ID_DOCUMENTO_FINANCEIRO = ?`, [x.id]);
  let bx = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO_BAIXA id, DATA_BAIXA data, DATA_BASE base, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO vb,
      VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO vbi, VALOR_DESCONTO_BAIXADO dsc, VALOR_JURO_BAIXADO jr, VALOR_MULTA_BAIXADO ml
    from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = ? and DATA_ESTORNO is null order by DATA_BAIXA, ID_DOCUMENTO_FINANCEIRO_BAIXA`, [x.id]);
  if (posicao) bx = bx.filter((b) => b.data <= iso(posicao));
  const soma = (f) => r2(bx.reduce((s, b) => s + Number(f(b) || 0), 0));
  const e = { k, numero: x.numero, valorDuplicata: Number(d.v), moeda: d.moeda, valorNaMoeda: Number(d.vi), cotEmissao: d.cot === null ? null : Number(d.cot),
    valorRecebido: soma((b) => b.vb), multaJuros: soma((b) => Number(b.jr) + Number(b.ml)), desconto: soma((b) => b.dsc), baixas: [] };
  if (!d.moeda) return e;
  for (const b of bx) e.baixas.push({ id: b.id, data: b.data, vb: Number(b.vb), indexado: Number(b.vbi), cot: await cotacao(t, d.moeda, b.base) });
  e.quitado = r2(e.valorRecebido + e.desconto) >= r2(e.valorDuplicata) - 0.005;
  e.saldoNaMoeda = r2(e.valorNaMoeda - e.baixas.reduce((s, b) => s + b.indexado, 0));
  e.cotUsada = dataCot ? await cotacao(t, d.moeda, iso(dataCot)) : null;
  e.saldoInd = e.quitado || e.cotUsada === null ? 0 : r2(Math.max(0, e.saldoNaMoeda) * e.cotUsada);
  e.recebidoConv = r2(e.baixas.reduce((s, b) => s + r2(b.indexado * b.cot), 0));
  e.variacao = r2(e.recebidoConv + e.saldoInd - e.valorDuplicata);
  return e;
}
const cenarioPlano = (dataCot) => (dataCot === D.c1 ? D.plano.c1 : dataCot === D.c2 ? D.plano.c2 : null);

// ---------- ajudantes: relatório ----------
function docsDaApi(json) {
  const m = new Map();
  const visitar = (o) => {
    if (Array.isArray(o)) return o.forEach(visitar);
    if (o && typeof o === 'object') {
      if (o.numeroDocumento && o.idDocumentoFinanceiro && !m.has(o.idDocumentoFinanceiro)) m.set(o.idDocumentoFinanceiro, o);
      Object.values(o).forEach(visitar);
    }
  };
  visitar(json);
  return [...m.values()];
}
function docsDaTela(tela) {
  const m = new Map();
  if (tela) for (const g of tela.grupos) for (const d of g.documentos) m.set(d.numero, { ...d, grupo: g });
  return m;
}
// Filtra (Limpar antes) e lê a tela. a: { pessoa:'p1'|'p2'|null, moedas, dataCotacao, agrupamento, permitirErro, semLer, ...demais args do passo }
async function filtrar(t, a = {}) {
  const { permitirErro, semLer, pessoa = 'p1', ...resto } = a;
  const P = pessoa === 'p1' ? D.p1 : pessoa === 'p2' ? D.p2 : null;
  // o login abre na última filial acessada (hoje a 11/CD SB); o cenário está na filial 1 (MTZ)
  const args = { emissao: D.emissao, agrupamento: 'Pessoa', estabelecimento: 'BARRACA MISSÕES - MTZ', ...(P ? { pessoa: P.busca } : {}), ...resto };
  if (!t._reabriu) { args.reabrir = true; t._reabriu = true; }
  const r = await R(t).filtrarRelatorio(args);
  if (!permitirErro && r.api.status !== 200) throw new Error(`relatório não gerado: status ${r.api.status} ${r.api.erro || ''} toasts=${(r.toasts || []).join(' | ')} inválidos=${(r.invalidos || []).join(',')}`);
  let tela = null;
  if (r.api.status === 200 && !semLer) tela = await R(t).lerTela().catch(() => null);
  return { r, tela, api: r.api.json || null, docs: docsDaTela(tela), apiDocs: r.api.json ? docsDaApi(r.api.json) : [] };
}
async function pdf(t, nome) { const x = await R(t).baixarPdf({ nome, pasta: EXPORTS }); return { ...x, norm: norm(x.texto) }; }
async function csv(t, nome) { const x = await R(t).baixarCsv({ nome, pasta: EXPORTS }); return { ...x, ...parseCsv(x.texto || '') }; }
async function xls(t, nome) { const x = await R(t).baixarXls({ nome, pasta: EXPORTS }); return { ...x, norm: norm(x.texto) }; }
function parseCsv(texto) {
  const todas = texto.split(/\r?\n/).filter(Boolean);
  const ini = Math.max(0, todas.findIndex((l) => /^Filial;/.test(l)));   // o CSV com moeda traz linhas de cabeçalho do filtro antes das colunas
  const linhas = todas.slice(ini);
  const cab = (linhas[0] || '').split(';');
  return { cab, linhasCsv: linhas, linhasAntes: todas.slice(0, ini), rows: linhas.slice(1).map((l) => { const c = l.split(';'); return Object.fromEntries(cab.map((k, i) => [k, c[i]])); }) };
}
const linhaCsv = (c, numero) => c.rows.find((r) => r.Documento === numero) || null;

// Confere, documento a documento, saldo indexado/variação/valores de moeda da TELA com a fórmula do banco e (quando existe e difere) com o número do plano.
async function confereDocs(t, run, chaves, dataCot, { posicao, prefixo = '', campos = ['si', 'v', 'dup', 'cotEmis', 'valMoeda', 'cotUsada'] } = {}) {
  const plano = cenarioPlano(dataCot);
  const out = {};
  for (const k of chaves) {
    const esp = await esperado(t, k, dataCot, { posicao });
    const d = run.docs.get(esp.numero);
    out[k] = { esp: { saldoInd: esp.saldoInd, variacao: esp.variacao, recebidoConv: esp.recebidoConv, cotUsada: esp.cotUsada }, tela: d && d.moeda && { saldoIndexado: d.moeda.saldoIndexado, variacao: d.moeda.variacao, rotulo: d.moeda.cotacaoRotulo, cotacaoUtilizada: d.moeda.cotacaoUtilizada } };
    const rot = `${prefixo}${k} ${esp.numero}`;
    if (!t.confere(`${rot}: aparece no relatório`, !!(d && d.moeda), true, { continuar: true })) continue;
    const m = d.moeda;
    if (campos.includes('dup')) t.confere(`${rot}: Valor Duplicata (banco)`, N(d.valorDuplicata), esp.valorDuplicata, { continuar: true });
    if (campos.includes('valMoeda')) t.confere(`${rot}: Valor na moeda (banco)`, N(m.valorNaMoeda), esp.valorNaMoeda, { continuar: true });
    if (campos.includes('cotEmis')) t.confere(`${rot}: cotação na emissão (banco)`, N(m.cotacaoEmissao), esp.cotEmissao, { continuar: true });
    if (campos.includes('cotUsada') && !esp.quitado && esp.saldoNaMoeda > 0) t.confere(`${rot}: cotação em ${dataCot} (banco)`, N(m.cotacaoUtilizada), esp.cotUsada, { continuar: true });
    if (campos.includes('si')) t.confere(`${rot}: Saldo Indexado (fórmula do banco)`, N(m.saldoIndexado), esp.saldoInd, { continuar: true });
    if (campos.includes('v')) t.confere(`${rot}: Variação (fórmula do banco)`, N(m.variacao), esp.variacao, { continuar: true });
    const pl = !posicao && plano && plano[k];
    if (pl) {
      if (campos.includes('si') && Math.abs(pl[0] - esp.saldoInd) > 0.005) t.confere(`${rot}: Saldo Indexado (número do plano)`, N(m.saldoIndexado), pl[0], { continuar: true });
      if (campos.includes('v') && Math.abs(pl[1] - esp.variacao) > 0.005) t.confere(`${rot}: Variação (número do plano / Jira)`, N(m.variacao), pl[1], { continuar: true });
    }
  }
  return out;
}

// Contraste WCAG do texto das linhas da moeda, das baixas e dos totais, pela cor calculada.
async function contraste(p) {
  return p.evaluate(() => {
    const parse = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(',').map((x) => parseFloat(x)); return { r: a[0], g: a[1], b: a[2], a: a.length > 3 ? a[3] : 1 }; };
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const fundo = (e) => {
      const camadas = [];
      for (let x = e; x; x = x.parentElement) { const b = parse(getComputedStyle(x).backgroundColor); if (b && b.a > 0) { camadas.push(b); if (b.a >= 0.99) break; } }
      let base = { r: 255, g: 255, b: 255 };
      for (const c of camadas.reverse()) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) };
      return base;
    };
    const razao = (e) => { const t = parse(getComputedStyle(e).color); if (!t) return null; const f = fundo(e); const tc = { r: t.r * t.a + f.r * (1 - t.a), g: t.g * t.a + f.g * (1 - t.a), b: t.b * t.a + f.b * (1 - t.a) }; const a = lum(tc), b = lum(f); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    const raiz = document.querySelector('.adjust-container');
    const grupos = { moeda: [], baixa: [], totais: [] };
    const textoProprio = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const varrer = (tr, g) => { for (const e of [tr, ...tr.querySelectorAll('*')]) if (textoProprio(e)) { const x = razao(e); if (x !== null) grupos[g].push({ razao: Math.round(x * 100) / 100, texto: e.textContent.trim().slice(0, 40), cor: getComputedStyle(e).color, fundo: JSON.stringify(fundo(e)) }); } };
    for (const tr of raiz.querySelectorAll('tr')) {
      const txt = tr.innerText.trim();
      if (tr.classList.contains('linha-moeda') || /^Moeda:/.test(txt)) varrer(tr, 'moeda');
      else if (/^Forma de Pagamento/.test(txt)) varrer(tr, 'baixa');
    }
    for (const tr of raiz.querySelectorAll('tfoot tr, .boxTotalizador tr')) varrer(tr, 'totais');
    const resumo = {};
    for (const [g, l] of Object.entries(grupos)) { const pior = l.slice().sort((a, b) => a.razao - b.razao)[0]; resumo[g] = { n: l.length, min: pior ? pior.razao : null, pior: pior || null }; }
    return { resumo, fundoPagina: getComputedStyle(document.body).backgroundColor };
  });
}

function blocoPdf(txt, nome, outros) {
  const i = txt.indexOf(nome); if (i < 0) return '';
  const fins = outros.map((o) => txt.indexOf(o, i + nome.length)).filter((x) => x > i);
  return txt.slice(i, fins.length ? Math.min(...fins) : i + 700);
}

module.exports = {
  tarefa: 'NMTZ-12072',
  titulo: 'Moeda indexadora no relatório Contas a Receber (Contas a Pagar sem alteração)',
  at: { url: 'https://erp-homologacao-nmtz-12072.viasoftcloud.com.br', base: 'AT: nmtz-12072' },
  dados: D,
  limiteCasoMin: 20,

  // Só CONFERE o cenário que o preparo gravou pela tela (nada é criado aqui). Divergência = erro de cenário.
  async preparar(t) {
    const falha = (m) => { throw new Error('cenário: ' + m); };
    for (const [moeda, data, valor] of D.cotacoes) {
      const l = await t.banco.consultar('select VALOR_COTACAO from MOEDA_DIARIA where ID_MOEDA = ? and DATA_COTACAO = ?', [moeda, data]);
      if (l.length !== 1) falha(`cotação da moeda ${moeda} em ${data}: ${l.length} registro(s) (esperado 1)`);
      if (Math.abs(Number(l[0].VALOR_COTACAO) - valor) > 0.0000005) falha(`cotação da moeda ${moeda} em ${data} = ${l[0].VALOR_COTACAO} (esperado ${valor})`);
    }
    for (const [moeda, data] of D.semCotacao) {
      const n = await t.banco.valor('select count(*) from MOEDA_DIARIA where ID_MOEDA = ? and DATA_COTACAO = ?', [moeda, data]);
      if (Number(n) !== 0) falha(`a moeda ${moeda} deveria NÃO ter cotação em ${data} (tem ${n})`);
    }
    for (const [nome, x] of Object.entries(D.tit)) {
      const l = await t.banco.linha(`select d.NUMERO_DOCUMENTO, d.TIPO_DOCUMENTO_FINANCEIRO TIPO_DOCUMENTO, d.ID_PESSOA, d.ID_FILIAL, d.DATA_DOCUMENTO, d.DATA_VENCIMENTO, d.STATUS, d.VALOR_DOCUMENTO_FINANCEIRO v,
          d.VALOR_DOCUMENTO_FINANCEIRO_INDEXADO vi, m.ID_MOEDA, m.VALOR_COTACAO
        from DOCUMENTO_FINANCEIRO d left join DOCUMENTO_FINANCEIRO_MOEDA_INDEXADORA m on m.ID_DOCUMENTO_FINANCEIRO = d.ID_DOCUMENTO_FINANCEIRO
        where d.ID_DOCUMENTO_FINANCEIRO = ?`, [x.id]);
      const erro = !l ? 'não existe'
        : l.NUMERO_DOCUMENTO !== x.numero ? `número ${l.NUMERO_DOCUMENTO}`
        : l.TIPO_DOCUMENTO !== 'DUPLICATA' ? `tipo ${l.TIPO_DOCUMENTO}`
        : l.ID_PESSOA !== x.pessoa || l.ID_FILIAL !== D.filialId ? `pessoa/filial ${l.ID_PESSOA}/${l.ID_FILIAL}`
        : l.DATA_DOCUMENTO !== x.emis || l.DATA_VENCIMENTO !== '2026-12-31' ? `datas ${l.DATA_DOCUMENTO} ${l.DATA_VENCIMENTO}`
        : l.STATUS !== x.status ? `status ${l.STATUS} (esperado ${x.status})`
        : Math.abs(Number(l.v) - x.valor) > 0.005 || Math.abs(Number(l.vi || 0) - x.indexado) > 0.005 ? `valores ${l.v}/${l.vi}`
        : (l.ID_MOEDA || null) !== x.moeda || (x.cot !== null && Math.abs(Number(l.VALOR_COTACAO) - x.cot) > 0.0000005) ? `moeda/cotação ${l.ID_MOEDA}/${l.VALOR_COTACAO}` : null;
      if (erro) falha(`documento ${nome} (${x.id}) ${erro}`);
    }
    const idsDocs = Object.values(D.tit).map((x) => x.id).join(',');
    const ativas = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO id, DATA_BAIXA d, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO vi from DOCUMENTO_FINANCEIRO_BAIXA
      where ID_DOCUMENTO_FINANCEIRO in (${idsDocs}) and DATA_ESTORNO is null order by 1, 2, ID_DOCUMENTO_FINANCEIRO_BAIXA`);
    const txt = ativas.map((x) => `${x.id}:${x.d}:${Number(x.vi)}`).join(' ');
    const esp = [`${ids.B.id}:2026-10-20:50`, `${ids.B.id}:2026-10-22:50`, `${ids.C.id}:2026-10-30:188.68`, `${ids.B2.id}:2026-10-20:50`, `${ids.F.id}:2026-10-24:100`, `${ids.F.id}:2026-10-27:100`, `${ids.H.id}:2026-10-30:188.68`, `${ids.I.id}:2026-10-30:188.68`].join(' ');
    if (txt !== esp) falha(`baixas ativas = ${txt} (esperado ${esp})`);
    const est = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO id, ID_DOCUMENTO_FINANCEIRO_BAIXA b from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO in (${idsDocs}) and DATA_ESTORNO is not null order by 2`);
    const txtEst = est.map((x) => `${x.id}:${x.b}`).join(' ');
    const espEst = `${ids.C.id}:24636 ${ids.B2.id}:24639`;
    if (txtEst !== espEst) falha(`baixas estornadas = ${txtEst} (esperado ${espEst})`);
  },

  casos: [
    // ============================ FILTROS ============================
    {
      id: 'caso-01-filtro-moeda-indexadora-chips-dolar-libra-sem-real',
      origem: 'Caso de Teste 01 - Exibir o campo Moeda Indexadora com seleção múltipla em chips e sem o Real',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Moeda Indexadora entre Data de Pagamento e Data de Cotação, lista sem Real e Dólar e Libra selecionados juntos como chips por nome',
      esperado: 'Rótulos em ordem: Data de Pagamento < Moeda Indexadora < Data de Cotação < Status; lista = Dólar, Euro, Peso, Libra, NMTZ-12071 (sem Real); chips "Dólar" e "Libra" ao mesmo tempo; Empresa e Estabelecimento continuam em chips por nome.',
      async executar(t) {
        const f = await R(t).lerFiltros({ reabrir: true, opcoesMoeda: true });
        t.guardar('rotulos', f.rotulos); t.guardar('opcoes', f.opcoesMoeda);
        const ix = (r) => f.rotulos.indexOf(r);
        t.confere('ordem: Data de Pagamento < Moeda Indexadora < Data de Cotação < Status', ix('Data de Pagamento') >= 0 && ix('Data de Pagamento') < ix('Moeda Indexadora') && ix('Moeda Indexadora') + 1 === ix('Data de Cotação') && ix('Data de Cotação') < ix('Status'), true, { continuar: true });
        t.confere('lista de moedas', [...(f.opcoesMoeda || [])].sort().join(','), ['Dólar', 'Euro', 'Libra', 'NMTZ-12071', 'Peso'].sort().join(','), { continuar: true });
        t.confere('lista sem Real', (f.opcoesMoeda || []).some((o) => /real/i.test(o)), false, { continuar: true });
        const c = await R(t).preencherFiltro({ moedas: ['Dólar', 'Libra'] });
        t.guardar('chips', c.campos.moedaIndexadora.chips);
        t.confere('chips Dólar e Libra juntos', c.campos.moedaIndexadora.chips.join(','), 'Dólar,Libra', { continuar: true });
        t.confere('Empresa em chip por nome', c.campos.empresa.chips.length > 0 && !/^\d+$/.test(c.campos.empresa.chips[0]), true, { continuar: true });
        t.confere('Estabelecimento em chip por nome', c.campos.filial.chips.length > 0 && !/^\d+$/.test(c.campos.filial.chips[0]), true, { continuar: true });
      },
    },
    {
      id: 'caso-02-filtro-data-cotacao-hoje-bloqueada-sem-moeda-libera-com-dolar',
      origem: 'Caso de Teste 02 - Iniciar a Data de Cotação na data atual e liberá-la somente com moeda selecionada',
      telas: ['Relatório Contas a Receber', 'Pessoa'],
      titulo: 'Data de Cotação nasce com hoje e bloqueada, libera com Dólar, volta para hoje ao remover o chip e ao Limpar, e o histórico da pessoa abre assim',
      esperado: 'Sem moeda: data de hoje, bloqueada, campo de data única (1 input). Com Dólar: habilitada. Remover o chip: data volta para hoje e bloqueia. Limpar: sem chips e hoje. Histórico da pessoa 16: pessoa no filtro, sem moeda, Data de Cotação hoje e bloqueada.',
      async executar(t) {
        const hoje = t.hoje();
        const f0 = await R(t).lerFiltros({ reabrir: true });
        t.guardar('inicial', f0.dataCotacao);
        t.confere('sem moeda: data de hoje', f0.dataCotacao.valor, hoje, { continuar: true });
        t.confere('sem moeda: bloqueada', f0.dataCotacao.desabilitado, true, { continuar: true });
        t.confere('campo de data única (1 input)', f0.dataCotacao.qtdInputs, 1, { continuar: true });
        t.confere('rótulo do campo', f0.dataCotacao.rotulo, 'Data de Cotação', { continuar: true });
        const c1 = await R(t).preencherFiltro({ moedas: ['Dólar'] });
        t.confere('com Dólar: habilitada', c1.campos.dataCotacao.desabilitado, false, { continuar: true });
        await R(t).preencherFiltro({ dataCotacao: D.c1 });
        const rm = await R(t).removerMoedaDoFiltro({ moeda: 'Dólar' });
        t.guardar('aposRemoverChip', { antes: rm.antes, chips: rm.depois.moedaChips, dataCotacao: rm.depois.dataCotacao.valor, desabilitada: rm.depois.dataCotacao.desabilitado });
        t.confere('ao remover o chip: sem chips', rm.depois.moedaChips.length, 0, { continuar: true });
        t.confere('ao remover o chip: data volta para hoje', rm.depois.dataCotacao.valor, hoje, { continuar: true });
        t.confere('ao remover o chip: bloqueia', rm.depois.dataCotacao.desabilitado, true, { continuar: true });
        await R(t).preencherFiltro({ moedas: ['Dólar'] });
        await R(t).preencherFiltro({ dataCotacao: D.c1 });
        const lp = await R(t).limparFiltros({});
        t.guardar('aposLimpar', { chips: lp.depois.moedaChips, dataCotacao: lp.depois.dataCotacao.valor, desabilitada: lp.depois.dataCotacao.desabilitado, agrupamento: lp.depois.agrupamento });
        t.confere('Limpar: sem chips', lp.depois.moedaChips.length, 0, { continuar: true });
        t.confere('Limpar: data de hoje', lp.depois.dataCotacao.valor, hoje, { continuar: true });
        t.confere('Limpar: bloqueada', lp.depois.dataCotacao.desabilitado, true, { continuar: true });
        const h = await R(t).abrirPeloHistoricoDaPessoa({ pessoa: D.p1.id });
        const fh = h.filtros;
        t.guardar('historico', { url: h.url, novaAba: h.novaAba, pessoa: fh.campos.pessoa.chips, moedas: fh.moedaChips, dataCotacao: fh.dataCotacao.valor, desabilitada: fh.dataCotacao.desabilitado });
        t.confere('histórico: pessoa no filtro', fh.campos.pessoa.chips.join(','), D.p1.nome, { continuar: true });
        t.confere('histórico: sem moeda', fh.moedaChips.length, 0, { continuar: true });
        t.confere('histórico: Data de Cotação hoje', fh.dataCotacao.valor, hoje, { continuar: true });
        t.confere('histórico: Data de Cotação bloqueada', fh.dataCotacao.desabilitado, true, { continuar: true });
      },
    },
    {
      id: 'caso-03-filtro-data-cotacao-vazia-ou-futura-nao-gera',
      origem: 'Caso de Teste 03 - Impedir aplicar o filtro com moeda selecionada sem Data de Cotação ou com data futura',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Com Dólar, Data de Cotação vazia ou de amanhã não gera o relatório; o calendário desabilita os dias futuros',
      esperado: 'Vazia: não gera (sem API 200), filtro aberto, campo obrigatório/inválido. Calendário: dias futuros desabilitados. Digitar amanhã: o campo não aceita e o relatório não é gerado.',
      async executar(t) {
        const amanha = t.hoje(1);
        const a = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '', permitirErro: true });
        const ra = a.r;
        t.guardar('vazia', { status: ra.api.status, invalidos: ra.invalidos, mensagens: ra.mensagens, toasts: ra.toasts, filtroAberto: ra.filtroAberto, chamadas: ra.chamadas, erro: ra.api.erro });
        t.confere('vazia: relatório não gerado (sem API 200)', ra.api.status === 200, false, { continuar: true });
        t.confere('vazia: filtro continua aberto', ra.filtroAberto, true, { continuar: true });
        t.confere('vazia: campo sinalizado (inválido, mensagem ou aviso)', (ra.invalidos || []).includes('dataCotacao') || (ra.mensagens || []).length > 0 || (ra.toasts || []).length > 0, true, { continuar: true });
        const pc = await R(t).preencherFiltro({ reabrir: true, moedas: ['Dólar'], dataCotacaoCalendario: amanha });
        t.guardar('calendario', pc.calendario);
        t.confere(`calendário: dia ${amanha} desabilitado`, pc.calendario && pc.calendario.desabilitado, true, { continuar: true });
        t.confere('calendário: não escolheu o dia futuro', pc.calendario && pc.calendario.clicou, false, { continuar: true });
        await R(t).preencherFiltro({ reabrir: true, moedas: ['Dólar'], dataCotacao: amanha });
        // o campo só valida ao perder o foco: Tab no próprio campo e espera antes de ler
        const campoData = t.p.locator('vs-filtro .p-sidebar p-calendar#dataCotacao input').first();
        await campoData.press('Tab'); await t.esperar(1500);
        const f = await R(t).lerFiltros({});
        t.guardar('valorAposDigitarAmanha (depois do Tab e 1,5 s)', f.dataCotacao.valor); t.guardar('mensagensDoFiltroAposTab', f.mensagens);
        t.confere('digitar amanhã: campo não aceita a data futura', f.dataCotacao.valor === amanha, false, { continuar: true });
        const b = await filtrar(t, { moedas: ['Dólar'], dataCotacao: amanha, permitirErro: true });
        t.guardar('amanha', { status: b.r.api.status, enviado: b.r.enviado && b.r.enviado.dataCotacao, invalidos: b.r.invalidos, mensagens: b.r.mensagens, toasts: b.r.toasts, filtroAberto: b.r.filtroAberto });
        t.confere('digitar amanhã: relatório não gerado (sem API 200)', b.r.api.status === 200, false, { continuar: true });
        t.confere('digitar amanhã: filtro continua aberto', b.r.filtroAberto, true, { continuar: true });
      },
    },
    {
      id: 'caso-04-relatorio-lista-so-duplicatas-das-moedas-selecionadas',
      origem: 'Caso de Teste 04 - Listar somente as duplicatas das moedas indexadoras selecionadas',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Pessoa 16 em outubro: Dólar lista 1, 2, 3 e 5; Dólar e Libra inclui o 4; o 6 (sem moeda) nunca; Peso na pessoa 41 com cotação na emissão 0,0035 em tela, API, PDF e XLS',
      esperado: 'P1 @02/11/2026: Dólar -> 1-1/1, 2-1/1, 3-1/1, 5-1/1; Dólar+Libra -> + 4-1/1; D (6-1/1) nunca com moeda. P2, Peso, Data de Cotação 15/10/2026 -> 11-1/1 com cotação na emissão 0,0035 (tela, API, PDF e XLS) e Saldo Indexado 3,50.',
      async executar(t) {
        const r1 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        const r2 = await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: D.c1 });
        const d = (r) => ordenado([...r.docs.keys()]);
        const api = (r) => ordenado(r.apiDocs.map((x) => x.numeroDocumento));
        t.guardar('dolar', { tela: d(r1), api: api(r1) }); t.guardar('dolarLibra', { tela: d(r2), api: api(r2) });
        t.confere('Dólar: duplicatas na tela', d(r1), '1-1/1,2-1/1,3-1/1,5-1/1', { continuar: true });
        t.confere('Dólar: duplicatas na API', api(r1), '1-1/1,2-1/1,3-1/1,5-1/1', { continuar: true });
        t.confere('Dólar e Libra: duplicatas na tela', d(r2), '1-1/1,2-1/1,3-1/1,4-1/1,5-1/1', { continuar: true });
        t.confere('Dólar e Libra: duplicatas na API', api(r2), '1-1/1,2-1/1,3-1/1,4-1/1,5-1/1', { continuar: true });
        t.confere('6-1/1 (sem moeda) fora das duas listas', r1.docs.has('6-1/1') || r2.docs.has('6-1/1'), false, { continuar: true });
        // Peso (reprovação 11/11: cotação na emissão não pode sair zerada)
        const p = await filtrar(t, { pessoa: 'p2', moedas: ['Peso'], dataCotacao: '15/10/2026' });
        const pe = p.docs.get('11-1/1'); const pa = p.apiDocs.find((x) => x.numeroDocumento === '11-1/1');
        t.guardar('peso', { docs: [...p.docs.keys()], moeda: pe && pe.moeda && pe.moeda.texto, api: pa && { cotacaoEmissao: pa.cotacaoEmissao, cotacaoUtilizada: pa.cotacaoUtilizada, saldoIndexado: pa.saldoIndexado } });
        t.confere('Peso: só a duplicata 11-1/1', ordenado([...p.docs.keys()]), '11-1/1', { continuar: true });
        t.confere('Peso: cotação na emissão na tela', pe && pe.moeda && pe.moeda.cotacaoEmissaoTxt, '0,0035', { continuar: true });
        t.confere('Peso: tela não mostra 0,0000', /0,0000/.test(pe && pe.moeda ? pe.moeda.texto : ''), false, { continuar: true });
        t.confere('Peso: cotação na emissão na API', N(pa && pa.cotacaoEmissao), 0.0035, { continuar: true });
        t.confere('Peso: Saldo Indexado na tela', N(pe && pe.moeda && pe.moeda.saldoIndexado), 3.5, { continuar: true });
        const f = await pdf(t, 'c04-peso-pessoa.pdf'); const x = await xls(t, 'c04-peso-pessoa.xls');
        t.guardar('arquivos', [f.arquivo, x.arquivo]);
        t.confere('PDF: cotação na emissão 0,0035', /Cotação na emissão:\s*0,0035/.test(f.norm), true, { continuar: true });
        t.confere('PDF: sem cotação na emissão zerada', /emissão:\s*0,0{4,6}(?!\d)/.test(f.norm), false, { continuar: true });
        t.confere('XLS: cotação na emissão 0,0035', /Cotação emissão:\s*0,0035/.test(x.norm), true, { continuar: true });
        t.confere('XLS: sem cotação na emissão zerada', /emissão:\s*0,0{4,6}(?!\d)/.test(x.norm), false, { continuar: true });
      },
    },
    {
      id: 'caso-05-relatorio-sem-moeda-tres-agrupamentos-como-hoje',
      origem: 'Caso de Teste 05 - Gerar o relatório como hoje quando nenhuma moeda indexadora for selecionada',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Pessoa 16 sem moeda em Pessoa, Complemento e Data de Vencimento, e com Itens da NF, Resumo Faixa de Dias e Posição retroativa: 6 documentos, sem nada de moeda, valores iguais ao banco',
      esperado: '6 documentos (incl. 6-1/1); sem colunas Saldo Indexado/Variação, sem linha da moeda, sem baixas com cotação e sem Total por Moeda; Valor Duplicata/Valor Recebido iguais ao banco; exibeMoedaIndexadora false; cabeçalho sem Data de Cotação.',
      async executar(t) {
        const chaves = ['A', 'B', 'C', 'E', 'B2', 'D'];
        const exp = {}; for (const k of chaves) exp[k] = await esperado(t, k, null);
        const rodadas = [['Pessoa', {}], ['Complemento', {}], ['Data de Vencimento', {}], ['Pessoa + Itens da NF', { mostrarItensNf: true }], ['Pessoa + Resumo Faixa de Dias', { resumoFaixaDias: true, dataCobranca: t.hoje() }], ['Pessoa + Posição retroativa 25/10/2026', { posicaoRetroativa: '25/10/2026' }]];
        for (const [nome, extra] of rodadas) {
          const agr = nome.split(' + ')[0];
          const r = await filtrar(t, { agrupamento: agr, ...extra });
          t.guardar(nome, { docs: [...r.docs.keys()], colunas: r.tela && r.tela.grupos.map((g) => g.colunas), cabecalho: r.tela && r.tela.cabecalho, exibeMoedaIndexadora: r.api && r.api.exibeMoedaIndexadora, enviado: r.r.enviado && { dc: r.r.enviado.dataCotacao, moedas: r.r.enviado.moedaIndexadoraIdList } });
          t.confere(`${nome}: 6 documentos`, ordenado([...r.docs.keys()]), '1-1/1,2-1/1,3-1/1,4-1/1,5-1/1,6-1/1', { continuar: true });
          t.confere(`${nome}: exibeMoedaIndexadora false`, !!(r.api && r.api.exibeMoedaIndexadora), false, { continuar: true });
          t.confere(`${nome}: sem Saldo Indexado/Variação nas colunas`, (r.tela.grupos.flatMap((g) => g.colunas)).some((c) => /saldo indexado|varia/i.test(c)), false, { continuar: true });
          t.confere(`${nome}: sem linha da moeda`, [...r.docs.values()].some((d) => d.moeda), false, { continuar: true });
          t.confere(`${nome}: sem cotação nas baixas`, [...r.docs.values()].some((d) => d.baixas.some((b) => /cota/i.test(b.texto))), false, { continuar: true });
          t.confere(`${nome}: tela sem Saldo Indexado/Total por Moeda/Cotação`, /saldo indexado|total por moeda|cota[çc][ãa]o/i.test(r.tela.textoBruto), false, { continuar: true });
          t.confere(`${nome}: cabeçalho sem Data de Cotação`, r.tela.cabecalho.some((c) => /cota[çc][ãa]o|moeda/i.test(c)), false, { continuar: true });
          for (const k of chaves) {
            const d = r.docs.get(D.tit[k].numero);
            t.confere(`${nome}: ${exp[k].numero} Valor Duplicata (banco)`, N(d && d.valorDuplicata), exp[k].valorDuplicata, { continuar: true });
            if (!extra.posicaoRetroativa) t.confere(`${nome}: ${exp[k].numero} Valor Recebido (banco)`, N(d && d.valorRecebido), exp[k].valorRecebido, { continuar: true });
          }
        }
      },
    },
    {
      id: 'caso-06-filtro-cotacao-ausente-bloqueia-geracao',
      origem: 'Caso de Teste 06 - Bloquear a geração quando faltar cotação',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Moeda sem cotação na Data de Cotação bloqueia com mensagem única; só a moeda com cotação gera',
      esperado: 'Libra@24/10 -> não gera, filtro aberto, "Não há cotação cadastrada para Libra em 24/10/2026."; Dólar+Euro+Libra@28/10 -> uma única mensagem "Não há cotação cadastrada para Dólar e Libra em 28/10/2026."; só Dólar@24/10 -> gera; Dólar@31/10 -> não gera ("...para Dólar em 31/10/2026."), sem usar a cotação de 30/10.',
      async executar(t) {
        const msg = (r) => [r.api.erro, ...(r.toasts || []), ...(r.dialogos || []), ...(r.mensagens || [])].filter(Boolean).join(' | ');
        const cenarios = [
          ['Libra@24/10', ['Libra'], '24/10/2026', 'Não há cotação cadastrada para Libra em 24/10/2026'],
          ['Dólar+Euro+Libra@28/10', ['Dólar', 'Euro', 'Libra'], '28/10/2026', 'Não há cotação cadastrada para Dólar e Libra em 28/10/2026'],
          ['Dólar@24/10', ['Dólar'], '24/10/2026', null],
          ['Dólar@31/10', ['Dólar'], '31/10/2026', 'Não há cotação cadastrada para Dólar em 31/10/2026'],
        ];
        for (const [nome, moedas, data, esperada] of cenarios) {
          const r = await filtrar(t, { moedas, dataCotacao: data, permitirErro: true, semLer: !!esperada });
          t.guardar(nome, { status: r.r.api.status, mensagem: msg(r.r), filtroAberto: r.r.filtroAberto, enviado: r.r.enviado && r.r.enviado.dataCotacao, docs: [...r.docs.keys()] });
          if (esperada) {
            t.confere(`${nome}: relatório não gerado`, r.r.api.status === 200, false, { continuar: true });
            t.confere(`${nome}: mensagem`, msg(r.r).includes(esperada + '.'), true, { continuar: true });
            t.confere(`${nome}: uma única mensagem de cotação mostrada ao usuário (toast)`, (([...(r.r.toasts || []), ...(r.r.dialogos || [])].join(' | ')).match(/Não há cotação/g) || []).length, 1, { continuar: true });
            t.confere(`${nome}: filtro continua aberto`, r.r.filtroAberto, true, { continuar: true });
          } else {
            t.confere(`${nome}: gerado (API 200)`, r.r.api.status, 200, { continuar: true });
            t.confere(`${nome}: Libra sem cotação não bloqueia (só Dólar nos documentos)`, ordenado([...r.docs.keys()]), '1-1/1,2-1/1,3-1/1,5-1/1', { continuar: true });
          }
        }
      },
    },

    // ============================ DADOS DA TELA ============================
    {
      id: 'caso-07-relatorio-colunas-atuais-cabecalho-data-cotacao-e-tema',
      origem: 'Caso de Teste 07 - Manter as colunas atuais e exibir o cabeçalho da Data de Cotação',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Dólar@02/11: colunas atuais mantidas, B igual ao relatório sem moeda, cabeçalho com Data de Cotação e "Somente duplicatas com moeda indexadora" (tela, CSV, PDF, XLS) e legibilidade nos temas claro e escuro',
      esperado: 'Colunas Dias Vencidos..Situação; B: Valor Recebido 500 e Saldo Corrigido 500 como sem moeda; cabeçalho "Data de Cotação: 02/11/2026" e "Somente duplicatas com moeda indexadora" na tela, CSV, PDF ("Somente c/ moeda indexadora") e XLS; textos legíveis (contraste >= 4,5) nos dois temas.',
      async executar(t) {
        const a = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        t.guardar('cabecalho', a.tela.cabecalho); t.guardar('colunas', a.tela.grupos[0].colunas);
        t.confere('colunas atuais mantidas', a.tela.grupos[0].colunas.join('|'), D.colunasTela.join('|'), { continuar: true });
        t.confere('cabeçalho da tela: Data de Cotação', a.tela.cabecalho.some((c) => c === 'Data de Cotação: 02/11/2026'), true, { continuar: true });
        t.confere('cabeçalho da tela: Somente duplicatas com moeda indexadora', a.tela.cabecalho.some((c) => /Somente duplicatas com moeda indexadora/.test(c)), true, { continuar: true });
        const sem = await filtrar(t, {});
        const bA = a.docs.get('2-1/1'), bS = sem.docs.get('2-1/1');
        t.confere('B: Valor Recebido igual ao sem moeda', N(bA.valorRecebido), N(bS.valorRecebido), { continuar: true });
        t.confere('B: Valor Recebido 500', N(bA.valorRecebido), 500, { continuar: true });
        t.confere('B: Saldo Corrigido igual ao sem moeda', N(bA.saldoCorrigido), N(bS.saldoCorrigido), { continuar: true });
        t.confere('B: Saldo Corrigido 500', N(bA.saldoCorrigido), 500, { continuar: true });
        // arquivos (refiltra com moeda para exportar)
        await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1, semLer: true });
        const c = await csv(t, 'c07-pessoa.csv'); const f = await pdf(t, 'c07-pessoa.pdf'); const x = await xls(t, 'c07-pessoa.xls');
        t.guardar('arquivos', [c.arquivo, f.arquivo, x.arquivo]); t.guardar('csvCabecalho', c.linhasCsv.slice(0, 3));
        t.confere('CSV: Data de Cotação 02/11/2026', /Data de Cota[çc][ãa]o[:;]\s*02\/11\/2026/.test(c.texto), true, { continuar: true });
        t.confere('CSV: Somente duplicatas com moeda indexadora', /Somente (duplicatas )?c\/? ?(om )?moeda indexadora/i.test(c.texto), true, { continuar: true });
        t.confere('PDF: Data de Cotação 02/11/2026', f.norm.includes('Data de Cotação: 02/11/2026'), true, { continuar: true });
        t.confere('PDF: Somente c/ moeda indexadora', f.norm.includes('Somente c/ moeda indexadora'), true, { continuar: true });
        t.confere('XLS: Data de Cotação 02/11/2026', x.norm.includes('Data de Cotação: 02/11/2026'), true, { continuar: true });
        t.confere('XLS: Somente duplicatas com moeda indexadora', x.norm.includes('Somente duplicatas com moeda indexadora'), true, { continuar: true });
        // tema claro/escuro com a moeda aplicada (o relatório da tela é o do último filtro)
        await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        try {
          const temas = {};
          for (const tema of ['claro', 'escuro']) {
            const alt = await R(t).alternarTema({ para: tema });
            const lt = await R(t).lerTela();
            const ct = await contraste(t.p);
            temas[tema] = { tema: alt.tema, resumo: ct.resumo, fundo: ct.fundoPagina };
            t.confere(`tema ${tema}: aplicado`, alt.tema, tema, { continuar: true });
            for (const s of ['Saldo Indexado', 'Variação', 'Cotação em 02/11/2026', 'Cotação na baixa', 'Data de Cotação: 02/11/2026', 'Total por Moeda']) t.confere(`tema ${tema}: texto "${s}" presente`, lt.textoBruto.includes(s), true, { continuar: true });
            for (const g of ['moeda', 'baixa', 'totais']) {
              t.confere(`tema ${tema}: ${g} com texto lido (${ct.resumo[g].n} elementos)`, ct.resumo[g].n > 0, true, { continuar: true });
              t.confere(`tema ${tema}: contraste mínimo ${g} >= 4,5 (pior ${ct.resumo[g].min})`, ct.resumo[g].min !== null && ct.resumo[g].min >= 4.5, true, { continuar: true });
            }
          }
          t.guardar('temas', temas);
        } finally {
          await R(t).alternarTema({ para: 'claro' }).catch(() => {});
        }
      },
    },
    {
      id: 'caso-08-1-relatorio-linha-moeda-cotacao-em-a-e-e',
      origem: 'Caso de Teste 8.1 - Exibir a linha da moeda e a cotação de referência conforme a situação',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Duplicata A (US$ 200, em aberto) e E (£ 100): linha da moeda com nome, valor na moeda, cotação na emissão e "Cotação em 02/11/2026"',
      esperado: 'A: Dólar (US$), US$ 200,00, emissão 5,0000, "Cotação em 02/11/2026" 5,5000; E: Libra (£), £ 100,00, emissão 7,0000, 7,0500. (Os valores do texto do Jira estão trocados: valem os do cenário.)',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: D.c1 });
        const a = r.docs.get('1-1/1'), e = r.docs.get('4-1/1');
        t.guardar('A', a.moeda); t.guardar('E', e.moeda);
        t.confere('A: moeda', a.moeda.moeda, 'Dólar (US$)', { continuar: true });
        t.confere('A: valor na moeda', a.moeda.valorNaMoedaTxt, 'US$ 200,00', { continuar: true });
        t.confere('A: cotação na emissão', a.moeda.cotacaoEmissaoTxt, '5,0000', { continuar: true });
        t.confere('A: rótulo da cotação', /^Cotação em 02\/11\/2026/.test(a.moeda.cotacaoRotulo || ''), true, { continuar: true });
        t.confere('A: cotação em 02/11/2026', a.moeda.cotacaoUtilizadaTxt, '5,5000', { continuar: true });
        t.confere('E: moeda', e.moeda.moeda, 'Libra (£)', { continuar: true });
        t.confere('E: valor na moeda', e.moeda.valorNaMoedaTxt, '£ 100,00', { continuar: true });
        t.confere('E: cotação na emissão', e.moeda.cotacaoEmissaoTxt, '7,0000', { continuar: true });
        t.confere('E: rótulo da cotação', /^Cotação em 02\/11\/2026/.test(e.moeda.cotacaoRotulo || ''), true, { continuar: true });
        t.confere('E: cotação em 02/11/2026', e.moeda.cotacaoUtilizadaTxt, '7,0500', { continuar: true });
        await confereDocs(t, r, ['A', 'E'], D.c1);
      },
    },
    {
      id: 'caso-08-2-relatorio-cotacao-de-cada-baixa-b-e-f',
      origem: 'Caso de Teste 8.2 - Exibir cotações das baixas em duplicata parcialmente baixada',
      telas: ['Relatório Contas a Receber'],
      titulo: 'B (baixas de 20/10 e 22/10) e F (24/10 e 27/10): cada baixa na sua linha com a cotação do dia; centavos conferidos com 2 casas e com A@26/10 (5,123456)',
      esperado: 'B: baixa 20/10 cotação 5,2000 e 22/10 4,8000, cada uma na sua linha; linha da moeda "Cotação em 02/11/2026" 5,5000. F: 24/10 5,1000 e 27/10 5,0000. Saldo indexado/variação sem divergência de centavos pela fórmula (2 casas), também em 26/10 (A 1.024,69 / +24,69).',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        const b = r.docs.get('2-1/1');
        t.guardar('B', { baixas: b.baixas.map((x) => x.texto), moeda: b.moeda.texto });
        t.confere('B: 2 linhas de baixa', b.baixas.length, 2, { continuar: true });
        t.confere('B: baixa 20/10 cotação', N(b.baixas[0] && b.baixas[0].cotacaoNaBaixa), 5.2, { continuar: true });
        t.confere('B: baixa 20/10 data', b.baixas[0] && b.baixas[0].pagamento, '20/10/2026', { continuar: true });
        t.confere('B: baixa 22/10 cotação', N(b.baixas[1] && b.baixas[1].cotacaoNaBaixa), 4.8, { continuar: true });
        t.confere('B: baixa 22/10 data', b.baixas[1] && b.baixas[1].pagamento, '22/10/2026', { continuar: true });
        t.confere('B: baixas com 4 casas', b.baixas.map((x) => (x.cotacaoNaBaixaTxt || '').split(' ')[0]).join(','), '5,2000,4,8000', { continuar: true });
        t.confere('B: linha da moeda "Cotação em 02/11/2026" 5,5000', `${/^Cotação em 02\/11\/2026/.test(b.moeda.cotacaoRotulo || '')} ${b.moeda.cotacaoUtilizadaTxt}`, 'true 5,5000', { continuar: true });
        await confereDocs(t, r, ['A', 'B', 'B2'], D.c1);
        const rf = await filtrar(t, { pessoa: 'p2', moedas: ['Dólar'], dataCotacao: D.c1 });
        const f = rf.docs.get('7-1/1');
        t.guardar('F', { baixas: f.baixas.map((x) => x.texto), moeda: f.moeda.texto });
        t.confere('F: 2 linhas de baixa', f.baixas.length, 2, { continuar: true });
        t.confere('F: baixa 24/10 cotação', N(f.baixas[0] && f.baixas[0].cotacaoNaBaixa), 5.1, { continuar: true });
        t.confere('F: baixa 27/10 cotação', N(f.baixas[1] && f.baixas[1].cotacaoNaBaixa), 5.0, { continuar: true });
        t.confere('F: baixas com 4 casas', f.baixas.map((x) => (x.cotacaoNaBaixaTxt || '').split(' ')[0]).join(','), '5,1000,5,0000', { continuar: true });
        // centavos: A@26/10 (5,123456) e os demais da pessoa 16 pela fórmula com 2 casas
        const r26 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '26/10/2026' });
        t.guardar('A@26/10', r26.docs.get('1-1/1').moeda);
        await confereDocs(t, r26, ['A', 'B', 'B2'], '26/10/2026', { prefixo: '@26/10 ' });
        const a26 = r26.docs.get('1-1/1').moeda;
        t.confere('@26/10 A: Saldo Indexado 1.024,69 (plano)', N(a26.saldoIndexado), 1024.69, { continuar: true });
        t.confere('@26/10 A: Variação +24,69', N(a26.variacao), 24.69, { continuar: true });
      },
    },
    {
      id: 'caso-08-3-relatorio-cotacao-na-baixa-quitada-c-h-i',
      origem: 'Caso de Teste 8.3 - Exibir cotação da baixa em duplicata quitada',
      telas: ['Relatório Contas a Receber'],
      titulo: 'C (pessoa 16) e H e I (pessoa 41), quitadas em 30/10: a linha da moeda mostra "Cotação na baixa (30/10/2026)" 5,3000 e não "Cotação em"',
      esperado: 'C, H e I: rótulo "Cotação na baixa (30/10/2026)" com 5,3000.',
      async executar(t) {
        const r1 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        const r2 = await filtrar(t, { pessoa: 'p2', moedas: ['Dólar'], dataCotacao: D.c1 });
        for (const [k, r] of [['C', r1], ['H', r2], ['I', r2]]) {
          const d = r.docs.get(D.tit[k].numero);
          t.guardar(k, d.moeda);
          t.confere(`${k}: rótulo`, d.moeda.cotacaoRotulo, 'Cotação na baixa (30/10/2026)', { continuar: true });
          t.confere(`${k}: cotação na baixa`, d.moeda.cotacaoUtilizadaTxt, '5,3000', { continuar: true });
          t.confere(`${k}: sem "Cotação em" na linha da moeda`, /Cotação em \d/.test(d.moeda.texto), false, { continuar: true });
        }
      },
    },
    {
      id: 'caso-09-saldo-indexado-g-cotacao-c1-c2',
      origem: 'Caso de Teste 09 - Calcular o Saldo Indexado e a Variação da duplicata em aberto',
      telas: ['Relatório Contas a Receber'],
      titulo: 'G (US$ 500, emissão gravada a 6,00) em 02/11 (5,50) e 03/11 (4,50) e A (+100,00)',
      esperado: 'G: cotação na emissão 6,0000 (a gravada, não a 5,10 alterada depois); @02/11 Saldo Indexado 2.750,00 / Variação -250,00; @03/11 2.250,00 / -750,00; Valor Duplicata 3.000,00 nas duas. A @02/11: +100,00 com sinal "+". (O Jira escreve "+R$ 250" para o G: a conta dá -250.)',
      async executar(t) {
        const g1 = await filtrar(t, { pessoa: 'p2', moedas: ['Dólar'], dataCotacao: D.c1 });
        const g2 = await filtrar(t, { pessoa: 'p2', moedas: ['Dólar'], dataCotacao: D.c2 });
        for (const [nome, r, dc, si, v] of [['@02/11', g1, D.c1, 2750, -250], ['@03/11', g2, D.c2, 2250, -750]]) {
          const g = r.docs.get('8-1/1');
          t.guardar(`G ${nome}`, g.moeda);
          t.confere(`G ${nome}: cotação na emissão 6,0000`, g.moeda.cotacaoEmissaoTxt, '6,0000', { continuar: true });
          t.confere(`G ${nome}: Valor Duplicata 3.000,00`, N(g.valorDuplicata), 3000, { continuar: true });
          t.confere(`G ${nome}: Saldo Indexado (plano)`, N(g.moeda.saldoIndexado), si, { continuar: true });
          t.confere(`G ${nome}: Variação (plano)`, N(g.moeda.variacao), v, { continuar: true });
          t.confere(`G ${nome}: Variação com sinal "${rsVar(v)}"`, g.moeda.variacaoTxt, rsVar(v), { continuar: true });
          await confereDocs(t, r, ['G'], dc, { prefixo: nome + ' ' });
        }
        const a = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        const da = a.docs.get('1-1/1');
        t.guardar('A @02/11', da.moeda);
        t.confere('A: Variação +100,00 com sinal "+"', da.moeda.variacaoTxt, '+ R$ 100,00', { continuar: true });
        await confereDocs(t, a, ['A'], D.c1, { prefixo: '@02/11 ' });
      },
    },
    {
      id: 'caso-10-relatorio-quitada-uma-baixa-c-cotacao-c1-c2',
      origem: 'Caso de Teste 10 - Manter os valores da duplicata quitada numa única baixa pela cotação do dia da baixa',
      telas: ['Relatório Contas a Receber'],
      titulo: 'C quitada em uma baixa (30/10 a 5,30) com Data de Cotação 02/11 e 03/11; H e I (quitadas pela proposta) registradas',
      esperado: 'C @02/11 e @03/11: Saldo Indexado 0,00, Valor Recebido 1.000,00, Variação +60,00 (US$ 200 x 5,30 - 1.000, número do Jira/PO), idêntica nas duas datas, Valor Duplicata 1.000,00. Reprovação 11/11: a variação sumia depois de quitar. H e I: registrar o que a tela mostra.',
      async executar(t) {
        const r1 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        const r2 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c2 });
        const esp = await esperado(t, 'C', D.c1);
        t.guardar('C no banco', { baixas: esp.baixas, valorRecebido: esp.valorRecebido, recebidoConv: esp.recebidoConv, variacaoPelaFormula: esp.variacao });
        for (const [nome, r] of [['@02/11', r1], ['@03/11', r2]]) {
          const c = r.docs.get('3-1/1');
          t.guardar(`C ${nome}`, { valorRecebido: c.valorRecebido, valorDuplicata: c.valorDuplicata, moeda: c.moeda.texto });
          t.confere(`C ${nome}: Saldo Indexado 0,00`, N(c.moeda.saldoIndexado), 0, { continuar: true });
          t.confere(`C ${nome}: Valor Recebido 1.000,00`, N(c.valorRecebido), 1000, { continuar: true });
          t.confere(`C ${nome}: Valor Duplicata 1.000,00`, N(c.valorDuplicata), 1000, { continuar: true });
          t.confere(`C ${nome}: Variação +60,00 (Jira/PO)`, N(c.moeda.variacao), 60, { continuar: true });
          t.confere(`C ${nome}: Variação pela fórmula do banco (indexado gravado na baixa)`, N(c.moeda.variacao), esp.variacao, { continuar: true });
        }
        t.confere('C: variação idêntica em 02/11 e 03/11', N(r1.docs.get('3-1/1').moeda.variacao), N(r2.docs.get('3-1/1').moeda.variacao), { continuar: true });
        const p2 = await filtrar(t, { pessoa: 'p2', moedas: ['Dólar'], dataCotacao: D.c1 });
        for (const k of ['H', 'I']) {
          const d = p2.docs.get(D.tit[k].numero); const e = await esperado(t, k, D.c1);
          t.guardar(`${k} (quitada pela proposta, US$ 188,68) o que a tela mostra`, { saldoIndexado: d.moeda.saldoIndexadoTxt, variacao: d.moeda.variacaoTxt, valorRecebido: d.valorRecebidoTxt, rotulo: d.moeda.cotacaoRotulo, variacaoPelaFormula: e.variacao });
          t.confere(`${k}: Saldo Indexado 0,00`, N(d.moeda.saldoIndexado), 0, { continuar: true });
        }
      },
    },
    {
      id: 'caso-11-relatorio-b-baixas-pela-cotacao-do-dia-e-saldo-aberto',
      origem: 'Caso de Teste 11 - Converter cada baixa pela cotação do próprio dia e recalcular só o saldo em aberto',
      telas: ['Relatório Contas a Receber'],
      titulo: 'B com baixas de R$ 260 (20/10 a 5,20) e R$ 240 (22/10 a 4,80): só o saldo em aberto muda com a Data de Cotação',
      esperado: 'B: baixas R$ 260,00 e R$ 240,00; @02/11 saldo 550,00 / +50,00; @03/11 450,00 / -50,00; Valor Recebido 500 e Valor Duplicata 1.000 nas duas.',
      async executar(t) {
        const r1 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        const r2 = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c2 });
        for (const [nome, r, si, v] of [['@02/11', r1, 550, 50], ['@03/11', r2, 450, -50]]) {
          const b = r.docs.get('2-1/1');
          t.guardar(`B ${nome}`, { moeda: b.moeda.texto, baixas: b.baixas.map((x) => x.texto), valorRecebido: b.valorRecebido });
          t.confere(`B ${nome}: baixas em R$`, b.baixas.map((x) => x.formaPagamentoTxt).join(' | '), 'Dinheiro: R$ 260,00 | Dinheiro: R$ 240,00', { continuar: true });
          t.confere(`B ${nome}: Valor Recebido 500`, N(b.valorRecebido), 500, { continuar: true });
          t.confere(`B ${nome}: Valor Duplicata 1.000`, N(b.valorDuplicata), 1000, { continuar: true });
          t.confere(`B ${nome}: Saldo Indexado (plano)`, N(b.moeda.saldoIndexado), si, { continuar: true });
          t.confere(`B ${nome}: Variação (plano)`, N(b.moeda.variacao), v, { continuar: true });
          await confereDocs(t, r, ['B'], nome === '@02/11' ? D.c1 : D.c2, { prefixo: nome + ' ' });
        }
      },
    },
    {
      id: 'caso-12-relatorio-multa-juros-descontos-iguais-com-e-sem-moeda',
      origem: 'Caso de Teste 12 - Manter Multa+Juros e descontos em R$',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Acréscimo Recebido, Desconto Concedido, Multa+Juros, Pontualidade e Antecipação iguais com Dólar@02/11 e sem moeda, documento a documento (pessoas 16 e 41)',
      esperado: 'H: Multa+Juros R$ 20,00 (multa 10 + juros 10) e Desconto Concedido R$ 10,00; I: desconto 10; F e B iguais; os cinco campos iguais com e sem moeda em cada documento.',
      async executar(t) {
        const campos = ['acrescimoRecebido', 'descontoConcedido', 'multaJuros', 'descontoPontualidade', 'descontoAntecipacao'];
        for (const [nome, pessoa] of [['pessoa 16', 'p1'], ['pessoa 41', 'p2']]) {
          const com = await filtrar(t, { pessoa, moedas: ['Dólar'], dataCotacao: D.c1 });
          const sem = await filtrar(t, { pessoa });
          for (const [num, dc] of com.docs) {
            const ds = sem.docs.get(num);
            if (!t.confere(`${nome} ${num}: aparece também sem moeda`, !!ds, true, { continuar: true })) continue;
            for (const c of campos) t.confere(`${nome} ${num}: ${c} igual com e sem moeda`, N(dc[c]), N(ds[c]), { continuar: true });
          }
          if (pessoa === 'p2') {
            for (const k of ['H', 'I']) {
              const e = await esperado(t, k, D.c1); const d = com.docs.get(D.tit[k].numero);
              t.guardar(`${k} banco`, { multaJuros: e.multaJuros, desconto: e.desconto }); t.guardar(`${k} tela`, { multaJuros: d.multaJuros, descontoConcedido: d.descontoConcedido });
              t.confere(`${k}: Acréscimo Recebido = multa + juros baixados (banco)`, N(d.acrescimoRecebido), e.multaJuros, { continuar: true });
              t.confere(`${k}: Desconto Concedido (banco)`, N(d.descontoConcedido), e.desconto, { continuar: true });
            }
            t.confere('H: Acréscimo Recebido R$ 20,00 (= multa 10 + juros 10 baixados)', N(com.docs.get('9-1/1').acrescimoRecebido), 20, { continuar: true });
            t.confere('H: Desconto Concedido R$ 10,00', N(com.docs.get('9-1/1').descontoConcedido), 10, { continuar: true });
            t.confere('I: Desconto Concedido R$ 10,00', N(com.docs.get('10-1/1').descontoConcedido), 10, { continuar: true });
          }
        }
        // Multa+Juros e Desconto Pontualidade CALCULADOS pelo relatório (documentos em aberto A, B, E, G) com percentuais e Data para Cobrança
        const calc = ['multaJuros', 'descontoPontualidade', 'descontoAntecipacao', 'valorDuplicata', 'saldoCorrigido'];
        const valores = {}; let algumDiferenteDeZero = false;
        for (const [dtNome, cobranca] of [['depois do vencimento', '15/01/2027'], ['antes do vencimento', '30/11/2026']]) {
          for (const [nome, pessoa, chaves] of [['pessoa 16', 'p1', ['A', 'B', 'E']], ['pessoa 41', 'p2', ['G']]]) {
            const base = { pessoa, percentualJuros: '1,00', percentualDesconto: '1,00', dataCobranca: cobranca };
            const com = await filtrar(t, { ...base, moedas: ['Dólar', 'Libra'], dataCotacao: D.c1 });
            const sem = await filtrar(t, base);
            for (const k of chaves) {
              const num = D.tit[k].numero; const dc = com.docs.get(num), ds = sem.docs.get(num);
              if (!t.confere(`cobrança ${cobranca} ${nome} ${k} ${num}: aparece com e sem moeda`, !!(dc && ds), true, { continuar: true })) continue;
              valores[`${cobranca} ${k} ${num}`] = { com: Object.fromEntries(calc.map((c) => [c, dc[c + 'Txt']])), sem: Object.fromEntries(calc.map((c) => [c, ds[c + 'Txt']])) };
              for (const c of calc) {
                t.confere(`cobrança ${cobranca} ${nome} ${k}: ${c} igual com e sem moeda`, N(dc[c]), N(ds[c]), { continuar: true });
                if (['multaJuros', 'descontoPontualidade', 'descontoAntecipacao'].includes(c) && Math.abs(ds[c] || 0) > 0.005) algumDiferenteDeZero = true;
              }
            }
          }
        }
        t.guardar('Multa+Juros/Pontualidade/Antecipação/Valor Duplicata/Saldo Corrigido calculados (texto da tela, com e sem moeda)', valores);
        t.confere('pelo menos um Multa+Juros, Desconto Pontualidade ou Desconto Antecipação calculado é diferente de zero (o teste não passa vazio)', algumDiferenteDeZero, true, { continuar: true });
      },
    },
    {
      id: 'caso-13-relatorio-totais-saldo-indexado-variacao-tres-agrupamentos',
      origem: 'Caso de Teste 13 - Exibir Saldo Indexado e Variação nos totais',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Pessoa 16 com Dólar e Libra@02/11 em Pessoa, Complemento e Data de Vencimento: totais do grupo, Total Filial, Total Geral, por Situação e por Moeda; sem moeda sem esses totais',
      esperado: 'Rodapé do grupo Saldo Indexado 3.180,00 e Variação +300,00 (plano; com C = 0,00 o relatório dá +240,00); Total Filial e Total Geral com Saldo Indexado, Variação e o valor de cada moeda; Total por Situação = soma dos documentos por situação (igual ao do relatório sem moeda sem o documento 6-1/1); sem moeda: sem Saldo Indexado/Variação/Total por Moeda.',
      async executar(t) {
        const chaves = ['A', 'B', 'C', 'E', 'B2'];
        let si = 0, va = 0, dolar = 0, libra = 0;
        for (const k of chaves) { const e = await esperado(t, k, D.c1); si += e.saldoInd; va += e.variacao; if (e.moeda === 1) dolar += e.valorNaMoeda; else libra += e.valorNaMoeda; }
        si = r2(si); va = r2(va);
        t.guardar('fórmula do banco', { saldoIndexado: si, variacao: va, dolar, libra });
        // sem moeda, mesma pessoa: referência do Total por Situação
        const sem = await filtrar(t, {});
        t.guardar('sem moeda', { geral: sem.tela.totais.geral, porSituacao: sem.tela.totais.porSituacao, filial: sem.tela.totais.filial, porMoeda: sem.tela.totais.porMoeda });
        t.confere('sem moeda: totais sem Saldo Indexado/Variação', Object.keys(sem.tela.totais.geral || {}).some((k) => /saldo indexado|varia/i.test(k)), false, { continuar: true });
        t.confere('sem moeda: sem Total por Moeda', sem.tela.totais.porMoeda, null, { continuar: true });
        const d6 = (await esperado(t, 'D', null)).valorDuplicata - (await esperado(t, 'D', null)).valorRecebido;
        for (const agr of ['Pessoa', 'Complemento', 'Data de Vencimento']) {
          const r = await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: D.c1, agrupamento: agr });
          const g = r.tela.grupos.find((x) => x.rodape) || {};
          const rod = (g.rodape && g.rodape.valores) || {};
          const tot = r.tela.totais;
          t.guardar(agr, { rodape: rod, porMoedaGrupo: g.rodape && g.rodape.totalPorMoeda, filial: tot.filial, geral: tot.geral, porSituacao: tot.porSituacao, porMoeda: tot.porMoeda, grupos: r.tela.grupos.length, quantidade: g.rodape && g.rodape.quantidadeTxt });
          t.confere(`${agr}: rodapé do grupo Saldo Indexado (plano 3.180,00)`, N(numBR(rod['Saldo Indexado'])), 3180, { continuar: true });
          t.confere(`${agr}: rodapé do grupo Variação (plano +300,00)`, N(numBR(rod['Variação'])), 300, { continuar: true });
          t.confere(`${agr}: rodapé do grupo Saldo Indexado (fórmula do banco)`, N(numBR(rod['Saldo Indexado'])), si, { continuar: true });
          t.confere(`${agr}: rodapé do grupo Variação (fórmula do banco)`, N(numBR(rod['Variação'])), va, { continuar: true });
          t.confere(`${agr}: quantidade do grupo`, g.rodape && g.rodape.quantidadeTxt, 'Quantidade: 5', { continuar: true });
          t.confere(`${agr}: Total Filial com Saldo Indexado`, N(numBR(tot.filial['Saldo Indexado'])), 3180, { continuar: true });
          t.confere(`${agr}: Total Filial com Variação (plano +300,00)`, N(numBR(tot.filial['Variação'])), 300, { continuar: true });
          t.confere(`${agr}: Total Filial com Dólar`, tot.filial['Dólar (US$)'], 'US$ 800,00', { continuar: true });
          t.confere(`${agr}: Total Filial com Libra`, tot.filial['Libra (£)'], '£ 100,00', { continuar: true });
          t.confere(`${agr}: Total Geral com Saldo Indexado`, N(numBR((tot.geral || {})['Saldo Indexado'])), 3180, { continuar: true });
          t.confere(`${agr}: Total Geral com Variação (plano +300,00)`, N(numBR((tot.geral || {})['Variação'])), 300, { continuar: true });
          t.confere(`${agr}: Total Geral com Dólar e Libra`, JSON.stringify(tot.porMoeda), JSON.stringify({ 'Dólar (US$)': 'US$ 800,00', 'Libra (£)': '£ 100,00' }), { continuar: true });
          t.confere(`${agr}: Total por Situação sem colunas novas`, Object.keys(tot.porSituacao || {}).join(','), 'Pendente,Renegociado,Quitado,Vencida', { continuar: true });
          const esp = { Pendente: r2(numBR(sem.tela.totais.porSituacao.Pendente) - d6), Quitado: numBR(sem.tela.totais.porSituacao.Quitado), Renegociado: numBR(sem.tela.totais.porSituacao.Renegociado), Vencida: numBR(sem.tela.totais.porSituacao.Vencida) };
          for (const s of Object.keys(esp)) t.confere(`${agr}: Total por Situação ${s} = relatório sem moeda sem o 6-1/1`, N(numBR(tot.porSituacao[s])), esp[s], { continuar: true });
        }
      },
    },
    {
      id: 'caso-14-relatorio-total-por-moeda-dolar-e-libra-separados',
      origem: 'Caso de Teste 14 - Totalizar o valor na moeda separadamente por moeda',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Pessoa 16 com Dólar, Libra e Euro@02/11: Dólar US$ 800,00 e Libra £ 100,00 em colunas separadas, sem somar, e Euro em nenhum total (Pessoa e Data de Vencimento)',
      esperado: 'Total do grupo Dólar US$ 800,00 e Libra £ 100,00 separados; Euro (cotação em 02/11, sem duplicata) fora de todos os totais; agrupando por Data de Vencimento idem (todas as duplicatas vencem em 31/12: o caso "vencimento diferente" não é reproduzível neste cenário).',
      async executar(t) {
        t.anotar('Cenário: as duplicatas têm o mesmo vencimento (31/12/2026); o caso "vencimento diferente" do Jira não é reproduzível.');
        for (const agr of ['Pessoa', 'Data de Vencimento']) {
          const r = await filtrar(t, { moedas: ['Dólar', 'Libra', 'Euro'], dataCotacao: D.c1, agrupamento: agr });
          const g = r.tela.grupos.find((x) => x.rodape); const tot = r.tela.totais;
          t.guardar(agr, { grupo: g.rodape.totalPorMoeda, filial: tot.filial, geral: tot.porMoeda, api: r.api.totalMoeda });
          t.confere(`${agr}: total do grupo por moeda`, (g.rodape.totalPorMoeda || []).join(' | '), 'Dólar US$ 800,00 | Libra £ 100,00', { continuar: true });
          t.confere(`${agr}: Total Filial Dólar e Libra`, `${tot.filial['Dólar (US$)']} | ${tot.filial['Libra (£)']}`, 'US$ 800,00 | £ 100,00', { continuar: true });
          t.confere(`${agr}: Total por Moeda`, JSON.stringify(tot.porMoeda), JSON.stringify({ 'Dólar (US$)': 'US$ 800,00', 'Libra (£)': '£ 100,00' }), { continuar: true });
          t.confere(`${agr}: Euro em nenhum total (tela)`, /euro/i.test(JSON.stringify([g.rodape, tot])), false, { continuar: true });
          t.confere(`${agr}: Euro em nenhum total (API)`, (r.api.totalMoeda || []).some((x) => /euro/i.test(x.nomeMoeda)), false, { continuar: true });
          t.confere(`${agr}: valores na moeda não somados (API Dólar / Libra)`, (r.api.totalMoeda || []).map((x) => `${x.nomeMoeda}:${x.valorNaMoeda}`).join(','), 'Dólar:800,Libra:100', { continuar: true });
        }
      },
    },

    // ============================ PDF ============================
    {
      id: 'caso-15-pdf-informacoes-de-moeda-tres-agrupamentos',
      origem: 'Caso de Teste 15 - Exibir no PDF as informações de moeda indexadora',
      telas: ['Relatório Contas a Receber'],
      titulo: 'PDF da pessoa 16 com Dólar e Libra@02/11 em Pessoa, Complemento e Data de Vencimento: cabeçalho, Saldo Indexado e Variação por documento, linha da moeda e cotações das baixas',
      esperado: 'Cabeçalho com "Data de Cotação: 02/11/2026" e "Somente c/ moeda indexadora" mantendo o Período Emissão; por documento Saldo Indexado e Variação na mesma linha; linha com Moeda (nome e sigla), Valor na moeda e Cotação na emissão; "Cotação em 02/11/2026" em A, B e E; B com duas baixas, cada uma com Forma de Pagamento, Data de Pagamento e cotação do dia (5,2000 e 4,8000).',
      async executar(t) {
        const pdfs = {}; let primeiro = true;
        for (const [agr, sufixo] of [['Pessoa', 'pessoa'], ['Complemento', 'complemento'], ['Data de Vencimento', 'vencimento']]) {
          await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: D.c1, agrupamento: agr, semLer: !primeiro });
          const f = await pdf(t, `c15-${sufixo}.pdf`); pdfs[agr] = f.arquivo;
          const n = f.norm;
          t.guardar(agr, { arquivo: f.arquivo, paginas: f.paginas });
          t.confere(`${agr}: PDF baixado`, !!f.arquivo, true, { continuar: true });
          t.confere(`${agr}: Data de Cotação`, n.includes('Data de Cotação: 02/11/2026'), true, { continuar: true });
          t.confere(`${agr}: Somente c/ moeda indexadora`, n.includes('Somente c/ moeda indexadora'), true, { continuar: true });
          t.confere(`${agr}: Período Emissão mantido`, n.includes('Período Emissão: 01/10/2026 a 31/10/2026'), true, { continuar: true });
          t.confere(`${agr}: colunas Saldo Indexado e Variação`, /Saldo\s+Indexado/.test(n) && /Varia[çc][ãa]o/.test(n), true, { continuar: true });
          for (const k of ['A', 'B', 'B2', 'E']) {
            const e = await esperado(t, k, D.c1);
            t.confere(`${agr}: ${e.numero} Saldo Indexado e Variação na mesma linha`, n.includes(`${rs(e.saldoInd)} ${rsVar(e.variacao)}`), true, { continuar: true });
          }
          t.confere(`${agr}: Moeda Dólar (US$) e valor na moeda`, n.includes('Moeda: Dólar (US$) Valor na moeda: US$ 200,00'), true, { continuar: true });
          t.confere(`${agr}: Moeda Libra (£) e valor na moeda`, n.includes('Moeda: Libra (£) Valor na moeda: £ 100,00'), true, { continuar: true });
          t.confere(`${agr}: Cotação na emissão Dólar 5,0000 e Libra 7,0000`, n.includes('Cotação na emissão: 5,0000') && n.includes('Cotação na emissão: 7,0000'), true, { continuar: true });
          t.confere(`${agr}: "Cotação em 02/11/2026" em A, B, E (pelo menos 3)`, (n.match(/Cotação em 02\/11\/2026/g) || []).length >= 3, true, { continuar: true });
          t.guardar(`${agr} ocorrências de "Cotação em 02/11/2026"`, (n.match(/Cotação em 02\/11\/2026/g) || []).length);
          t.confere(`${agr}: B baixa 20/10 com forma, data e cotação`, /Forma de Pagamento: Dinheiro: R\$ 260,00 Pagamento: 20\/10\/2026 Cotação na baixa: 5,2000/.test(n), true, { continuar: true });
          t.confere(`${agr}: B baixa 22/10 com forma, data e cotação`, /Forma de Pagamento: Dinheiro: R\$ 240,00 Pagamento: 22\/10\/2026 Cotação na baixa: 4,8000/.test(n), true, { continuar: true });
          primeiro = false;
        }
        t.guardar('arquivos', pdfs);
      },
    },
    {
      id: 'caso-15-pdf-linha-divisoria-entre-blocos-visual',
      origem: 'Caso de Teste 15 - Exibir no PDF as informações de moeda indexadora',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Layout do PDF: linha divisória entre os blocos de cada documento (conferência visual)',
      esperado: 'Linha divisória entre os blocos (documento, baixas e moeda) no PDF; conferir visualmente nos arquivos c15-pessoa.pdf, c15-complemento.pdf e c15-vencimento.pdf.',
      manual: 'layout do PDF (linha divisória entre blocos) é conferência visual; arquivos gerados pelo caso-15-pdf-informacoes-de-moeda-tres-agrupamentos',
    },
    {
      id: 'caso-16-pdf-totais-iguais-aos-da-tela',
      origem: 'Caso de Teste 16 - Exibir no PDF os totais iguais aos da tela',
      telas: ['Relatório Contas a Receber'],
      titulo: 'PDF da pessoa 16 com Dólar e Libra@02/11: total do grupo, Total Filial, Total Geral, Total por Situação e Total por Moeda com os mesmos valores da tela',
      esperado: 'Total do grupo Saldo Indexado 3.180,00 / +300,00 / Dólar US$ 800,00 e £ 100,00; Total Geral, Total Filial e Total por Situação com Saldo Indexado e Variação e um único Desconto; bloco Total por Moeda; valores do PDF = tela.',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: D.c1 });
        const f = await pdf(t, 'c16-pessoa.pdf'); const n = f.norm;
        const tot = r.tela.totais; const g = r.tela.grupos.find((x) => x.rodape);
        const heads = ['Total Filial', 'Total Geral', 'Total por Situação', 'Total por Moeda'];
        const blocos = Object.fromEntries(heads.map((h) => [h, blocoPdf(n, h, heads.filter((x) => x !== h))]));
        t.guardar('arquivo', f.arquivo); t.guardar('totaisTela', { filial: tot.filial, geral: tot.geral, porSituacao: tot.porSituacao, porMoeda: tot.porMoeda, grupo: g.rodape.valores });
        t.guardar('blocosPdf', blocos);
        t.confere('PDF: total do grupo Saldo Indexado 3.180,00 e Variação +300,00 (plano)', n.includes(`${rs(3180)} ${rsVar(300)}`), true, { continuar: true });
        t.confere('PDF: total do grupo Saldo Indexado 3.180,00 e Variação +240,00 (fórmula do banco)', n.includes(`${rs(3180)} ${rsVar(240)}`), true, { continuar: true });
        t.confere('PDF: total do grupo Dólar US$ 800,00 e Libra £ 100,00', n.includes('Total por moeda: Dólar US$ 800,00 Libra £ 100,00'), true, { continuar: true });
        for (const h of heads) t.confere(`PDF: bloco "${h}" presente`, n.includes(h), true, { continuar: true });
        for (const h of ['Total Filial', 'Total Geral', 'Total por Situação']) {
          t.confere(`PDF: "${h}" com Saldo Indexado e Variação`, /Saldo\s+Indexado/.test(blocos[h]) && /Varia[çc][ãa]o/.test(blocos[h]), true, { continuar: true });
        }
        t.confere('PDF: Total Geral com um único Desconto', (blocos['Total Geral'].match(/\bDesconto\b/g) || []).length, 1, { continuar: true });
        t.confere('PDF: Total por Moeda com Dólar e Libra', /Dólar \(US\$\)/.test(blocos['Total por Moeda']) && /Libra \(£\)/.test(blocos['Total por Moeda']), true, { continuar: true });
        for (const c of ['Valor Duplicata', 'Valor Recebido', 'Saldo Corrigido', 'Saldo Indexado', 'Variação']) t.confere(`PDF contém o Total Geral da tela: ${c} (${(tot.geral || {})[c]})`, n.includes((tot.geral || {})[c]), true, { continuar: true });
        t.confere('PDF contém o Total Filial da tela', n.includes(`Total Filial ${tot.filial['Total Filial']}`), true, { continuar: true });
        for (const s of ['Pendente', 'Quitado']) t.confere(`PDF contém o Total por Situação da tela: ${s} (${tot.porSituacao[s]})`, n.includes(tot.porSituacao[s]), true, { continuar: true });
        for (const m of Object.values(tot.porMoeda || {})) t.confere(`PDF contém o Total por Moeda da tela: ${m}`, n.includes(m), true, { continuar: true });
      },
    },
    {
      id: 'caso-17-pdf-csv-xls-sem-moeda-tres-agrupamentos',
      origem: 'Caso de Teste 17 - Gerar PDF, CSV e XLS como hoje sem moeda',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Pessoa 16 sem moeda em Pessoa, Complemento e Data de Vencimento: PDF, CSV e XLS sem nada de moeda e CSV com as 18 colunas de hoje',
      esperado: 'PDF/CSV/XLS sem colunas, linhas ou blocos de moeda; CSV com as 18 colunas atuais (Filial..Situacao) e nenhuma das 6 novas.',
      async executar(t) {
        const re = /moeda|cota[çc][ãa]o|saldo\s+indexado|varia[çc][ãa]o/i;
        let primeiro = true;
        for (const [agr, sufixo] of [['Pessoa', 'pessoa'], ['Complemento', 'complemento'], ['Data de Vencimento', 'vencimento']]) {
          await filtrar(t, { agrupamento: agr, semLer: !primeiro }); primeiro = false;
          const f = await pdf(t, `c17-${sufixo}.pdf`); const c = await csv(t, `c17-${sufixo}.csv`); const x = await xls(t, `c17-${sufixo}.xls`);
          t.guardar(agr, { arquivos: [f.arquivo, c.arquivo, x.arquivo], csvCabecalho: c.linhasCsv[0], linhasCsv: c.linhasCsv.length - 1 });
          t.confere(`${agr}: PDF baixado`, !!f.arquivo, true, { continuar: true });
          t.confere(`${agr}: PDF sem moeda/cotação/saldo indexado/variação`, re.test(f.norm), false, { continuar: true });
          t.confere(`${agr}: CSV com as 18 colunas de hoje`, c.linhasCsv[0], D.csvCabecalhoSemMoeda, { continuar: true });
          t.confere(`${agr}: CSV sem as 6 colunas novas`, /Moeda|Valor na Moeda|Cotacao|Saldo Indexado|Variacao/.test(c.linhasCsv[0]), false, { continuar: true });
          t.confere(`${agr}: CSV com as 6 duplicatas`, c.rows.length, 6, { continuar: true });
          t.confere(`${agr}: XLS sem moeda/cotação/saldo indexado/variação`, re.test(x.norm), false, { continuar: true });
        }
      },
    },
    {
      id: 'caso-18-csv-xls-seis-colunas-de-moeda',
      origem: 'Caso de Teste 18 - Exportar as informações no CSV e no XLS',
      telas: ['Relatório Contas a Receber'],
      titulo: 'CSV e XLS da pessoa 16 com Dólar e Libra@02/11: 6 colunas no fim do CSV com os valores de A (e formato do Jira) e XLS com cabeçalho, linha da moeda, baixas e totais',
      esperado: 'CSV com as 6 colunas no fim (Moeda, Valor na Moeda, Cotacao Emissao, Cotacao Utilizada, Saldo Indexado, Variacao); A: Dólar, 200, 5, 5,5, 1.100, 100; formato escrito pelo Jira "200,00;5,00;5,50;1.100,00;100,00" (se o arquivo trouxer 200;5;5,5;1100;100, é divergência de formato). XLS: cabeçalho com Data de Cotação 02/11/2026, linha da moeda e baixas abaixo de cada documento, totais com Saldo Indexado, Variação e valor por moeda.',
      async executar(t) {
        await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: D.c1, semLer: true });
        const c = await csv(t, 'c18-pessoa.csv'); const x = await xls(t, 'c18-pessoa.xls');
        t.guardar('arquivos', [c.arquivo, x.arquivo]); t.guardar('csvCabecalho', c.linhasCsv[0]); t.guardar('csvLinhasAntesDoCabecalho', c.linhasAntes); t.guardar('csvLinhas', c.linhasCsv.slice(1));
        const seis = c.cab.slice(-6).join('|');
        t.confere('CSV: 6 colunas no fim', seis, 'Moeda|Valor na Moeda|Cotacao Emissao|Cotacao Utilizada|Saldo Indexado|Variacao', { continuar: true });
        t.confere('CSV: 5 duplicatas', c.rows.length, 5, { continuar: true });
        for (const k of ['A', 'B', 'C', 'E', 'B2']) {
          const e = await esperado(t, k, D.c1); const l = linhaCsv(c, e.numero);
          if (!t.confere(`CSV ${e.numero}: linha existe`, !!l, true, { continuar: true })) continue;
          t.confere(`CSV ${e.numero}: Moeda`, l.Moeda, e.moeda === 1 ? 'Dólar' : 'Libra', { continuar: true });
          t.confere(`CSV ${e.numero}: Valor na Moeda`, N(numBR(l['Valor na Moeda'])), e.valorNaMoeda, { continuar: true });
          t.confere(`CSV ${e.numero}: Cotacao Emissao`, N(numBR(l['Cotacao Emissao'])), e.cotEmissao, { continuar: true });
          if (!e.quitado && e.saldoNaMoeda > 0) t.confere(`CSV ${e.numero}: Cotacao Utilizada`, N(numBR(l['Cotacao Utilizada'])), e.cotUsada, { continuar: true });
          t.confere(`CSV ${e.numero}: Saldo Indexado`, N(numBR(l['Saldo Indexado'])), e.saldoInd, { continuar: true });
          t.confere(`CSV ${e.numero}: Variacao (fórmula do banco)`, N(numBR(l.Variacao)), e.variacao, { continuar: true });
          const pl = D.plano.c1[k]; if (pl && Math.abs(pl[1] - e.variacao) > 0.005) t.confere(`CSV ${e.numero}: Variacao (plano)`, N(numBR(l.Variacao)), pl[1], { continuar: true });
        }
        const la = linhaCsv(c, '1-1/1');
        const fim = la ? c.linhasCsv.find((l) => l.includes(';1-1/1;')).split(';').slice(-5).join(';') : null;
        t.guardar('A: 5 últimas colunas como estão no arquivo', fim);
        t.confere('CSV A: formato do Jira "200,00;5,00;5,50;1.100,00;100,00"', fim, '200,00;5,00;5,50;1.100,00;100,00', { continuar: true });
        // XLS
        t.guardar('xlsFormato', x.formato);
        t.confere('XLS: cabeçalho com Data de Cotação 02/11/2026', x.norm.includes('Data de Cotação: 02/11/2026'), true, { continuar: true });
        t.confere('XLS: linha da moeda abaixo de cada documento (5 linhas)', (x.norm.match(/Moeda: (Dólar|Libra)/g) || []).length, 5, { continuar: true });
        t.confere('XLS: baixas abaixo dos documentos (B 20/10 e 22/10, C 30/10)', /Cotação na baixa \(20\/10\/2026\)/.test(x.norm) && /Cotação na baixa \(22\/10\/2026\)/.test(x.norm) && /Cotação na baixa \(30\/10\/2026\)/.test(x.norm), true, { continuar: true });
        t.confere('XLS: totais com Saldo Indexado 3180 e Variação 240 (fórmula do banco)', /Moeda indexadora\t+Saldo Indexado\t3180(\.0+)?\tVariação\t240(\.0+)?/.test(x.texto || ''), true, { continuar: true });
        t.confere('XLS: totais com Saldo Indexado 3180 e Variação 300 (plano)', /Moeda indexadora\t+Saldo Indexado\t3180(\.0+)?\tVariação\t300(\.0+)?/.test(x.texto || ''), true, { continuar: true });
        t.confere('XLS: totais com valor por moeda (Dólar 800 e Libra 100)', /Dólar \(US\$\)\t+4\t800(\.0+)?\t/.test(x.texto || '') && /Libra \(£\)\t+1\t100(\.0+)?\t/.test(x.texto || ''), true, { continuar: true });
      },
    },
    {
      id: 'caso-19-relatorio-filtro-data-pagamento-todas-baixas-b',
      origem: 'Caso de Teste 19 - Considerar todas as baixas no cálculo indexado com filtro de Data de Pagamento',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Pessoa 16, Dólar@02/11 e Data de Pagamento de 20/10 a 20/10: B recebe só a 1ª baixa em Valor Recebido, lista as duas baixas e a variação continua +50,00',
      esperado: 'Valor Recebido de B = só a 1ª baixa (260,00, como sem moeda); B lista as duas baixas; Saldo Indexado 550,00 e Variação +50,00.',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1, pagamento: ['20/10/2026', '20/10/2026'] });
        const sem = await filtrar(t, { pagamento: ['20/10/2026', '20/10/2026'] });
        const b = r.docs.get('2-1/1'), bs = sem.docs.get('2-1/1');
        const e = await esperado(t, 'B', D.c1);
        t.guardar('docs com moeda', [...r.docs.keys()]); t.guardar('docs sem moeda', [...sem.docs.keys()]);
        t.guardar('B', { valorRecebido: b && b.valorRecebido, baixas: b && b.baixas.map((x) => x.texto), moeda: b && b.moeda && b.moeda.texto });
        t.confere('B aparece', !!b, true, { continuar: true });
        t.confere('B: Valor Recebido = só a baixa de 20/10 (260,00)', N(b && b.valorRecebido), e.baixas[0].vb, { continuar: true });
        t.confere('B: Valor Recebido igual ao sem moeda', N(b && b.valorRecebido), N(bs && bs.valorRecebido), { continuar: true });
        t.confere('B: lista as duas baixas', b && b.baixas.length, 2, { continuar: true });
        t.confere('B: Saldo Indexado 550,00', N(b && b.moeda && b.moeda.saldoIndexado), 550, { continuar: true });
        t.confere('B: Variação +50,00', N(b && b.moeda && b.moeda.variacao), 50, { continuar: true });
        await confereDocs(t, r, ['B'], D.c1, { prefixo: 'pagamento 20/10 ', campos: ['si', 'v'] });
      },
    },
    {
      id: 'caso-20-relatorio-posicao-retroativa-so-baixas-ate-a-data-b',
      origem: 'Caso de Teste 20 - Considerar só as baixas até a Posição retroativa',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Pessoa 16, Dólar@02/11 e Posição retroativa 21/10/2026: B mostra só a 1ª baixa, Saldo Indexado 825,00 e Variação +85,00',
      esperado: 'B: só a baixa de 20/10; Saldo Indexado 825,00 (US$ 150 x 5,50); Variação +85,00 (260 + 825 - 1.000).',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1, posicaoRetroativa: '21/10/2026' });
        const b = r.docs.get('2-1/1');
        t.guardar('docs', [...r.docs.keys()]); t.guardar('B', { baixas: b && b.baixas.map((x) => x.texto), moeda: b && b.moeda && b.moeda.texto, valorRecebido: b && b.valorRecebido });
        t.confere('B aparece', !!b, true, { continuar: true });
        t.confere('B: só a 1ª baixa (20/10)', b && b.baixas.map((x) => x.pagamento).join(','), '20/10/2026', { continuar: true });
        t.confere('B: Saldo Indexado 825,00 (plano)', N(b && b.moeda && b.moeda.saldoIndexado), 825, { continuar: true });
        t.confere('B: Variação +85,00 (plano)', N(b && b.moeda && b.moeda.variacao), 85, { continuar: true });
        await confereDocs(t, r, ['B'], D.c1, { posicao: '21/10/2026', prefixo: 'posição 21/10 ', campos: ['si', 'v'] });
      },
    },

    // ============================ CONTAS A PAGAR ============================
    {
      id: 'caso-21-contas-a-pagar-sem-moeda-tela-pdf-csv-xls',
      origem: 'Caso de Teste 21 - Manter o Contas a Pagar sem informações de moeda',
      telas: ['Relatório Contas a Pagar'],
      titulo: 'Contas a Pagar por Pessoa e por Data de Vencimento, entrada de 01/03/2026 a 31/03/2026: nada de moeda na tela, PDF, CSV e XLS e total da tela igual à API',
      esperado: 'Sem coluna/linha de moeda na tela, PDF, CSV e XLS (nenhum "Saldo Indexado", "Moeda", "Cotação"); Total Geral da tela = API.',
      async executar(t) {
        const re = /moeda|cota[çc][ãa]o|saldo\s+indexado/i;
        let primeiro = true;
        for (const [agr, sufixo] of [['Pessoa', 'pessoa'], ['Data de Vencimento', 'vencimento']]) {
          const f = await PG(t).filtrarRelatorio({ reabrir: primeiro, entrada: ['01/03/2026', '31/03/2026'], agrupamento: agr }); primeiro = false;
          if (f.api.status !== 200) throw new Error(`Contas a Pagar não gerou: status ${f.api.status} ${f.api.erro || ''} ${(f.toasts || []).join(' | ')}`);
          const tela = await PG(t).lerTela({});
          const j = f.api.json || {};
          const pa = await PG(t).baixarPdf({ nome: `c21-pagar-${sufixo}.pdf`, pasta: EXPORTS }); const ca = await PG(t).baixarCsv({ nome: `c21-pagar-${sufixo}.csv`, pasta: EXPORTS }); const xa = await PG(t).baixarXls({ nome: `c21-pagar-${sufixo}.xls`, pasta: EXPORTS });
          const totGeral = tela.paineis && tela.paineis['Total Geral'];
          t.guardar(agr, { cards: tela.cards.length, paineis: tela.paineis, apiTotais: Object.fromEntries(Object.entries(j).filter(([k, v]) => /^total/i.test(k) && typeof v === 'number')), arquivos: [pa.arquivo, ca.arquivo, xa.arquivo], csvCabecalho: (ca.texto || '').split(/\r?\n/)[0] });
          t.confere(`${agr}: tela gerou cards`, tela.cards.length > 0, true, { continuar: true });
          t.confere(`${agr}: tela sem moeda/cotação/saldo indexado`, re.test(tela.textoBruto || ''), false, { continuar: true });
          t.confere(`${agr}: PDF baixado`, !!pa.arquivo, true, { continuar: true });
          t.confere(`${agr}: PDF sem moeda/cotação/saldo indexado`, re.test(norm(pa.texto)), false, { continuar: true });
          t.confere(`${agr}: CSV sem moeda/cotação/saldo indexado`, re.test(ca.texto || ''), false, { continuar: true });
          t.confere(`${agr}: XLS sem moeda/cotação/saldo indexado`, re.test(xa.texto || ''), false, { continuar: true });
          t.confere(`${agr}: Total Geral da tela (Valor) = API totalValor`, N(numBR(totGeral && totGeral.Valor)), N(j.totalValor), { continuar: true });
          if (j.totalSaldo !== undefined) t.confere(`${agr}: Total Geral da tela (Saldo) = API totalSaldo`, N(numBR(totGeral && totGeral.Saldo)), N(j.totalSaldo), { continuar: true });
        }
        t.anotar('Comparação com produção não feita (opcional no plano).');
      },
    },
    {
      id: 'caso-22-banco-moeda-diaria-e-baixas-do-cenario',
      origem: 'Caso de Teste 22 - Manter Moeda diária e Baixa de Duplicatas funcionando com duplicatas indexadas',
      telas: ['Moeda diária', 'Baixa de Duplicatas'],
      titulo: 'Conferir no banco as cotações cadastradas, as baixas gravadas e C, H e I quitados (gravados pela tela no preparo do cenário)',
      esperado: 'Cotações cadastradas nas datas do cenário; baixas gravadas (8 ativas e 2 estornadas); duplicatas C, H e I com STATUS QUITADO. Foram feitas pela tela no preparo do cenário (sem passo adicional na suíte).',
      async executar(t) {
        const idsDocs = Object.values(D.tit).map((x) => x.id).join(',');
        const cot = await t.banco.consultar('select m.NOME_SINGULAR nome, md.DATA_COTACAO d, md.VALOR_COTACAO v from MOEDA_DIARIA md join (select distinct ID_MOEDA, NOME_SINGULAR from DOCUMENTO_FINANCEIRO_MOEDA_INDEXADORA) m on m.ID_MOEDA = md.ID_MOEDA where md.DATA_COTACAO between ? and ? order by 1, 2', ['2026-10-01', '2026-11-30']);
        t.guardar('cotações cadastradas (out-nov/2026)', cot.map((x) => `${x.nome} ${x.d} ${x.v}`));
        for (const [moeda, data, valor] of D.cotacoes) {
          const v = await cotacao(t, moeda, data);
          t.confere(`cotação moeda ${moeda} em ${data}`, N(v), valor, { continuar: true });
        }
        const at = await t.banco.valor(`select count(*) from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO in (${idsDocs}) and DATA_ESTORNO is null`);
        const es = await t.banco.valor(`select count(*) from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO in (${idsDocs}) and DATA_ESTORNO is not null`);
        t.confere('baixas ativas gravadas', Number(at), 8, { continuar: true });
        t.confere('baixas estornadas gravadas', Number(es), 2, { continuar: true });
        const bx = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO d, ID_DOCUMENTO_FINANCEIRO_BAIXA b, DATA_BAIXA data, DATA_ESTORNO est, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO vb, VALOR_DOCUMENTO_FINANCEIRO_BAIXADO_INDEXADO vbi from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO in (${idsDocs}) order by 1, 2`);
        t.guardar('baixas', bx.map((x) => `${x.d}/${x.b} ${x.data} R$ ${x.vb} US$ ${x.vbi}${x.est ? ' ESTORNADA ' + x.est : ''}`));
        for (const k of ['C', 'H', 'I']) await t.confereBanco(`${k} (${D.tit[k].numero}) quitada`, 'select STATUS from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO = ?', [D.tit[k].id], { STATUS: 'QUITADO' }, { continuar: true });
      },
    },
    {
      id: 'caso-23-relatorio-f-duas-baixas-cotacao-de-cada-uma',
      origem: 'Caso de Teste 23 - Calcular a duplicata quitada em duas baixas pela cotação de cada baixa',
      telas: ['Relatório Contas a Receber'],
      titulo: 'F (US$ 200 baixada em duas baixas de US$ 100 a 5,10 e 5,00) com Dólar@02/11: recebido convertido 1.010,00, Saldo Indexado 0,00 e Variação -30,00',
      esperado: 'F: baixas a 5,1000 (R$ 510,00) e 5,0000 (R$ 500,00), uma vez cada; recebido convertido 1.010,00; Saldo Indexado 0,00; sem "Cotação em"; Variação -30,00 (a baixa deste cenário gravou US$ 100 + US$ 100).',
      async executar(t) {
        const e = await esperado(t, 'F', D.c1);
        t.guardar('banco', { baixas: e.baixas, recebidoConv: e.recebidoConv, saldoNaMoeda: e.saldoNaMoeda });
        t.confere('banco: baixas em US$ 100 + US$ 100', e.baixas.map((b) => b.indexado).join('+'), '100+100', { continuar: true });
        const r = await filtrar(t, { pessoa: 'p2', moedas: ['Dólar'], dataCotacao: D.c1 });
        const f = r.docs.get('7-1/1'); const fa = r.apiDocs.find((x) => x.numeroDocumento === '7-1/1');
        t.guardar('F', { moeda: f.moeda.texto, baixas: f.baixas.map((b) => b.texto), api: fa && { valorRecebidoConvertido: fa.valorRecebidoConvertido, saldoIndexado: fa.saldoIndexado, variacao: fa.variacao, baixasMoeda: fa.baixasMoeda } });
        t.confere('F: cotações das baixas (uma vez cada)', f.baixas.map((b) => b.cotacaoNaBaixa).join(','), '5.1,5', { continuar: true });
        t.confere('F: valores das baixas em R$', f.baixas.map((b) => b.detalheIndexado).join(' | '), 'US$ 100,00 = R$ 510,00 | US$ 100,00 = R$ 500,00', { continuar: true });
        t.confere('F: recebido convertido 1.010,00 (API)', N(fa && fa.valorRecebidoConvertido), 1010, { continuar: true });
        t.confere('F: Saldo Indexado 0,00', N(f.moeda.saldoIndexado), 0, { continuar: true });
        t.confere('F: sem "Cotação em" na linha da moeda', /Cotação em \d/.test(f.moeda.texto), false, { continuar: true });
        t.confere('F: Variação -30,00 (plano)', N(f.moeda.variacao), -30, { continuar: true });
        await confereDocs(t, r, ['F'], D.c1, { campos: ['si', 'v', 'dup', 'cotEmis', 'valMoeda'] });
      },
    },
    {
      id: 'caso-24-relatorio-i-quitada-com-desconto-saldo-zero',
      origem: 'Caso de Teste 24 - Zerar o Saldo Indexado da duplicata quitada com desconto',
      telas: ['Relatório Contas a Receber'],
      titulo: 'I (quitada em 30/10 com desconto de R$ 10) com Dólar@02/11: Saldo Indexado 0,00 e linha "Cotação na baixa (30/10/2026)" sem "Cotação em"',
      esperado: 'I: Saldo Indexado 0,00; linha da moeda "Cotação na baixa (30/10/2026)" e sem "Cotação em".',
      async executar(t) {
        const r = await filtrar(t, { pessoa: 'p2', moedas: ['Dólar'], dataCotacao: D.c1 });
        const d = r.docs.get('10-1/1'); const e = await esperado(t, 'I', D.c1);
        t.guardar('I', { moeda: d.moeda.texto, desconto: d.descontoConcedidoTxt, valorRecebido: d.valorRecebidoTxt, banco: { desconto: e.desconto, baixas: e.baixas } });
        t.confere('I: Desconto Concedido R$ 10,00', N(d.descontoConcedido), 10, { continuar: true });
        t.confere('I: Saldo Indexado 0,00', N(d.moeda.saldoIndexado), 0, { continuar: true });
        t.confere('I: linha "Cotação na baixa (30/10/2026)"', d.linhas.some((l) => /Cotação na baixa \(30\/10\/2026\)/.test(l)), true, { continuar: true });
        t.confere('I: sem "Cotação em" em nenhuma linha', d.linhas.some((l) => /Cotação em \d/.test(l)), false, { continuar: true });
      },
    },
    {
      id: 'caso-25a-relatorio-b2-baixa-estornada-desconsiderada',
      origem: 'Caso de Teste 25 - Desconsiderar a baixa estornada',
      telas: ['Relatório Contas a Receber', 'Estorno'],
      titulo: 'B2 (baixa de 22/10 estornada) com Dólar@02/11: só a baixa de 20/10 aparece, Saldo Indexado 825,00 e Variação +85,00',
      esperado: 'B2 exibe só a linha da 1ª baixa (20/10), Saldo Indexado 825,00 e Variação +85,00 (260 + 825 - 1.000).',
      async executar(t) {
        const est = await t.banco.linha('select ID_DOCUMENTO_FINANCEIRO_BAIXA b, DATA_ESTORNO e from DOCUMENTO_FINANCEIRO_BAIXA where ID_DOCUMENTO_FINANCEIRO = ? and DATA_ESTORNO is not null', [D.tit.B2.id]);
        t.confere('banco: baixa 24639 de 22/10 estornada', est && est.b, 24639, { continuar: true });
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: D.c1 });
        const b = r.docs.get('5-1/1');
        t.guardar('B2', { baixas: b && b.baixas.map((x) => x.texto), moeda: b && b.moeda && b.moeda.texto, valorRecebido: b && b.valorRecebido });
        t.confere('B2 aparece', !!b, true, { continuar: true });
        t.confere('B2: só a baixa de 20/10', b && b.baixas.map((x) => x.pagamento).join(','), '20/10/2026', { continuar: true });
        t.confere('B2: Valor Recebido 260,00', N(b && b.valorRecebido), 260, { continuar: true });
        t.confere('B2: Saldo Indexado 825,00 (plano)', N(b && b.moeda && b.moeda.saldoIndexado), 825, { continuar: true });
        t.confere('B2: Variação +85,00 (plano)', N(b && b.moeda && b.moeda.variacao), 85, { continuar: true });
        await confereDocs(t, r, ['B2'], D.c1, { campos: ['si', 'v', 'dup', 'cotEmis', 'valMoeda', 'cotUsada'] });
      },
    },
    {
      id: 'caso-25b-relatorio-casas-decimais-peso-e-cotacao-26-10',
      origem: 'Caso de Teste 25 - Exibir a taxa da cotação com todas as casas decimais cadastradas na emissão e na baixa',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Peso 0,0035 na emissão (tela, PDF, CSV e XLS), Dólar de 5,123456 em 26/10 e cotações das baixas (5,2000 e 4,8000) com 4 casas',
      esperado: 'Peso: "0,0035" e nunca "0,0000" na tela, PDF, CSV e XLS; A@26/10 (cotação 5,123456): cotação utilizada com as casas cadastradas (anotar quantas a tela, o PDF, o CSV e o XLS mostram) e Saldo Indexado 1.024,69; cotações das baixas 5,2000 e 4,8000 com 4 casas.',
      async executar(t) {
        const p = await filtrar(t, { pessoa: 'p2', moedas: ['Peso'], dataCotacao: '15/10/2026' });
        const pe = p.docs.get('11-1/1');
        const f1 = await pdf(t, 'c25b-peso-pessoa.pdf'); const c1 = await csv(t, 'c25b-peso-pessoa.csv'); const x1 = await xls(t, 'c25b-peso-pessoa.xls');
        const lp = linhaCsv(c1, '11-1/1');
        t.guardar('Peso', { tela: pe && pe.moeda && pe.moeda.texto, csv: lp, arquivos: [f1.arquivo, c1.arquivo, x1.arquivo] });
        t.confere('Peso: tela cotação na emissão 0,0035', pe && pe.moeda && pe.moeda.cotacaoEmissaoTxt, '0,0035', { continuar: true });
        t.confere('Peso: tela sem 0,0000', /0,0000/.test(pe && pe.moeda ? pe.moeda.texto : ''), false, { continuar: true });
        t.confere('Peso: PDF cotação na emissão 0,0035', /Cotação na emissão:\s*0,0035/.test(f1.norm), true, { continuar: true });
        t.confere('Peso: PDF sem 0,0000', /emissão:\s*0,0{4,6}(?!\d)/.test(f1.norm), false, { continuar: true });
        t.confere('Peso: CSV Cotacao Emissao', lp && lp['Cotacao Emissao'], '0,0035', { continuar: true });
        t.confere('Peso: XLS cotação na emissão 0,0035', /Cotação emissão:\s*0,0035/.test(x1.norm), true, { continuar: true });
        t.confere('Peso: XLS sem 0,0000', /emissão:\s*0,0{4,6}(?!\d)/.test(x1.norm), false, { continuar: true });
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '26/10/2026' });
        const a = r.docs.get('1-1/1'); const b = r.docs.get('2-1/1');
        t.guardar('A@26/10 tela', a.moeda);
        t.confere('A@26/10: cotação utilizada na tela com as casas cadastradas (5,123456)', a.moeda.cotacaoUtilizadaTxt, '5,123456', { continuar: true });
        t.confere('A@26/10: Saldo Indexado 1.024,69', N(a.moeda.saldoIndexado), 1024.69, { continuar: true });
        t.confere('B: cotações das baixas com 4 casas', b.baixas.map((x) => (x.cotacaoNaBaixaTxt || '').split(' ')[0]).join(','), '5,2000,4,8000', { continuar: true });
        const f2 = await pdf(t, 'c25b-dolar-26-10-pessoa.pdf'); const c2 = await csv(t, 'c25b-dolar-26-10-pessoa.csv'); const x2 = await xls(t, 'c25b-dolar-26-10-pessoa.xls');
        const la = linhaCsv(c2, '1-1/1');
        const casas = (txt) => { const m = String(txt || '').match(/5,12\d*/); return m ? m[0] : null; };
        t.guardar('casas decimais de 5,123456 em cada saída', { tela: a.moeda.cotacaoUtilizadaTxt, pdf: casas((f2.norm.match(/Cotação em 26\/10\/2026[^:]*:\s*[\d,]+/) || [])[0]), csv: la && la['Cotacao Utilizada'], xls: casas((x2.norm.match(/Cotação utilizada:\s*[\d,]+/) || [])[0]) });
        t.confere('A@26/10: PDF com 5,123456', /Cotação em 26\/10\/2026[^:]*:\s*5,123456/.test(f2.norm), true, { continuar: true });
        t.confere('A@26/10: CSV Cotacao Utilizada 5,123456', la && la['Cotacao Utilizada'], '5,123456', { continuar: true });
        t.confere('A@26/10: XLS com 5,123456', /Cotação utilizada:\s*5,123456/.test(x2.norm), true, { continuar: true });
        t.confere('baixas: PDF com 5,2000 e 4,8000', f2.norm.includes('Cotação na baixa: 5,2000') && f2.norm.includes('Cotação na baixa: 4,8000'), true, { continuar: true });
        t.confere('baixas: XLS com 5,2000 e 4,8000 (casas cadastradas)', /Cotação na baixa \(20\/10\/2026\): 5,2000/.test(x2.norm) && /Cotação na baixa \(22\/10\/2026\): 4,8000/.test(x2.norm), true, { continuar: true });
      },
    },

    // ============================ ADICIONADOS ============================
    {
      id: 'a01-relatorio-total-filial-tela-pdf-xls',
      origem: 'ADICIONADO (não vem do Jira) - Total Filial na tela, no PDF e no XLS',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Com Dólar e Libra@02/11 comparar o Total Filial da tela com o do PDF e o do XLS',
      esperado: 'Total Filial igual na tela, no PDF e no XLS (a tela mostrou R$ 0,00 e o PDF R$ 1.760,00 na exploração); registrar os três valores.',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar', 'Libra'], dataCotacao: D.c1 });
        const f = await pdf(t, 'a01-pessoa.pdf'); const x = await xls(t, 'a01-pessoa.xls');
        const tela = numBR(r.tela.totais.filial['Total Filial']);
        const pdfV = numBR(((f.norm.match(/Total Filial\s+R\$\s*([\d.,]+)/) || [])[1]));
        const linhaX = x.abas[0].linhas.find((l) => l[0] === 'Total Filial');
        const xlsV = linhaX ? numBR(linhaX.slice(1).find((c) => c !== '')) : null;
        const esp = await esperado(t, 'A', D.c1);
        t.guardar('Total Filial', { tela: r.tela.totais.filial['Total Filial'], pdf: pdfV, xls: xlsV, totalFilialTelaCompleto: r.tela.totais.filial, valorRecebidoTotalGeral: r.tela.totais.geral['Valor Recebido'], arquivos: [f.arquivo, x.arquivo] });
        t.confere('Total Filial da tela = PDF', N(tela), N(pdfV), { continuar: true });
        t.confere('Total Filial do XLS = PDF', N(xlsV), N(pdfV), { continuar: true });
        t.confere('Total Filial da tela = Total Geral Valor Recebido da tela', N(tela), N(numBR(r.tela.totais.geral['Valor Recebido'])), { continuar: true });
        void esp;
      },
    },
    {
      id: 'a02-relatorio-data-cotacao-anterior-a-emissao-a',
      origem: 'ADICIONADO (não vem do Jira) - Data de Cotação anterior à emissão',
      telas: ['Relatório Contas a Receber'],
      titulo: 'A com Data de Cotação 12/10/2026 (antes da emissão em 15/10, Dólar a 5,10): Saldo Indexado 1.020,00 e Variação +20,00',
      esperado: 'A@12/10/2026 (Dólar 5,10): Saldo Indexado 1.020,00 e Variação +20,00.',
      async executar(t) {
        const r = await filtrar(t, { moedas: ['Dólar'], dataCotacao: '12/10/2026' });
        const a = r.docs.get('1-1/1');
        t.guardar('A', a && a.moeda);
        t.confere('A: Saldo Indexado 1.020,00 (plano)', N(a && a.moeda && a.moeda.saldoIndexado), 1020, { continuar: true });
        t.confere('A: Variação +20,00 (plano)', N(a && a.moeda && a.moeda.variacao), 20, { continuar: true });
        await confereDocs(t, r, ['A'], '12/10/2026', { campos: ['si', 'v', 'cotUsada'] });
      },
    },
    {
      id: 'a03-relatorio-pessoa-sem-documento-na-moeda-libra-p2',
      origem: 'ADICIONADO (não vem do Jira) - Pessoa sem documento na moeda selecionada',
      telas: ['Relatório Contas a Receber'],
      titulo: 'Pessoa 41 com só Libra@02/11 (a pessoa não tem duplicata em Libra): relatório sem documentos e sem erro',
      esperado: 'Relatório gerado (API 200) sem documentos para a pessoa 41, sem erro.',
      async executar(t) {
        const r = await filtrar(t, { pessoa: 'p2', moedas: ['Libra'], dataCotacao: D.c1, permitirErro: true });
        t.guardar('resultado', { status: r.r.api.status, erro: r.r.api.erro, toasts: r.r.toasts, dialogos: r.r.dialogos, docsTela: [...r.docs.keys()], docsApi: r.apiDocs.map((x) => x.numeroDocumento), texto: (r.r.texto || '').slice(0, 400) });
        t.confere('API 200', r.r.api.status, 200, { continuar: true });
        t.confere('sem documentos na API', r.apiDocs.length, 0, { continuar: true });
        t.confere('sem documentos na tela', r.docs.size, 0, { continuar: true });
        t.confere('sem toast de erro', (r.r.toasts || []).length, 0, { continuar: true });
      },
    },
  ],
};
