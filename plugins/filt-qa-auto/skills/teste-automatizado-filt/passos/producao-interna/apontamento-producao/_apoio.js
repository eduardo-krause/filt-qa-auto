// Tela: Processos › Produção Interna › Apontamento de Produção (/producao-interna/apontamento-producao, form /form?id=<ID_PRODUCAO_INTERNA_PONTAMENTO_PRODUCAO>)
// Ajudantes dos cenários desta tela (não é cenário).

const ROTA = '/producao-interna/apontamento-producao';
const FORM = 'form#form';
const QTD = 'p-inputnumber#quantidadeProduzida input';
const DATA = 'input[name=dataProducao]';

// "1.234,500" -> 1234.5 ; "10,00 UN" -> 10
const num = (s) => { const m = String(s == null ? '' : s).match(/-?[\d.]*\d(,\d+)?/); if (!m) return null; const x = m[0].replace(/\./g, '').replace(',', '.'); return isNaN(Number(x)) ? null : Number(x); };
const dataBr = (dias = 0) => { const d = new Date(); d.setDate(d.getDate() + dias); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };

async function abrirNovo(t) { await t.tela.abrir(t.p, ROTA + '/form'); await t.p.locator('input#ordemProducao').waitFor({ timeout: 30000 }); await t.tela.pronto(t.p, 600); }
async function abrirForm(t, id) {
  await t.tela.abrir(t.p, ROTA + '/form?id=' + id);
  await t.p.locator('input#ordemProducao').waitFor({ timeout: 30000 });
  await t.tela.pronto(t.p, 1200);
}

// Estado de um campo da tela: { valor, habilitado, link (href do "Abrir Cadastro" do campo) }
async function campo(t, sel, { linkNo } = {}) {
  const i = t.p.locator(sel).first();
  const valor = await i.inputValue().catch(() => '');
  const habilitado = await i.isEnabled().catch(() => false);
  let link = null;
  if (linkNo) link = await t.p.locator(linkNo).first().getAttribute('href').catch(() => null);
  return { valor, habilitado, link };
}

// Campos do card Configuração e do card Vincular ordem de produção.
async function lerCampos(t) {
  const g = (id) => `.form-group:has(input#${id}) a.link-cadastroRapido`;
  return {
    ordem: await campo(t, 'input#ordemProducao', { linkNo: g('ordemProducao') }),
    setor: await campo(t, 'input#setor', { linkNo: g('setor') }),
    natureza: await campo(t, 'input#naturezaOperacaoFilial', { linkNo: g('naturezaOperacaoFilial') }),
    item: await campo(t, 'input#itemProduzido', { linkNo: g('itemProduzido') }),
    local: await campo(t, 'input#localEstoque', { linkNo: g('localEstoque') }),
    quantidade: await campo(t, QTD),
    data: await campo(t, DATA),
  };
}

// Cards do nível principal do formulário, na ordem em que aparecem: [{ titulo, topo }]
async function lerCards(t) {
  return t.p.locator(FORM).evaluate((f) => [...f.children].filter((c) => c.tagName === 'P-ACCORDION').map((a) => {
    const h = a.querySelector('.header-title'); return { titulo: h ? h.innerText.replace(/\s+/g, ' ').trim() : '', topo: Math.round(a.getBoundingClientRect().top) };
  }));
}

// Texto do card Vincular ordem de produção: { rotulos: [...], dataEmissao, quantidadePlanejada } (null = não aparece)
async function lerCardVinculo(t) {
  const txt = await t.p.locator(FORM + ' p-accordion').first().innerText();
  const linhas = txt.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const depois = (rot) => { const i = linhas.indexOf(rot); return i >= 0 ? (linhas[i + 1] || '') : null; };
  return { linhas, dataEmissao: depois('Data emissão'), quantidadePlanejada: depois('Quantidade planejada') };
}

// Subseção Matérias-primas: { formula: { nome, tipo } | null, linhas: [...] }
async function lerMP(t) {
  return t.p.evaluate(() => {
    const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const n = (s) => { const m = String(s == null ? '' : s).match(/-?[\d.]*\d(,\d+)?/); if (!m) return null; const x = m[0].replace(/\./g, '').replace(',', '.'); return isNaN(Number(x)) ? null : Number(x); };
    const f = document.querySelector('form#form'); if (!f) return { formula: null, linhas: [] };
    const nome = f.querySelector('.formula'); const tipo = f.querySelector('.tipo-formula');
    const heads = [...f.querySelectorAll('.p-datatable-scrollable-header th')].map((th) => clean(th.innerText));
    const idx = (h) => heads.findIndex((x) => x.startsWith(h));
    const col = { mp: idx('Matéria-prima'), un: idx('Unidade'), lote: idx('Lote'), local: idx('Local de estoque'), perdas: heads.findIndex((x) => x === 'Perdas'), pperdas: idx('% Perdas'), comp: idx('Quantidade composição'), baixar: heads.findIndex((x) => x === 'Quantidade à baixar'), total: idx('Quantidade total a baixar'), custo: idx('Custo médio'), custoAq: idx('Custo aquisição'), custoTotal: heads.findIndex((x) => x === 'Custo total (R$)'), s1: idx('Saldo 1'), s2: idx('Saldo 2') };
    const linhas = [];
    f.querySelectorAll('.p-datatable-scrollable-body tbody.p-datatable-tbody tr').forEach((tr) => {
      const tds = [...tr.querySelectorAll('td')]; if (tds.length < 8) return;
      const c = (i) => (i >= 0 && tds[i] ? tds[i] : null);
      const txt = (i) => clean(c(i) ? c(i).innerText : '');
      const inp = (i) => (c(i) ? c(i).querySelector('input') : null);
      const nomeMp = txt(col.mp); const m = nomeMp.match(/^(\d+)\s*-\s*(.*)$/);
      const href = (c(col.mp) && c(col.mp).querySelector('a') ? c(col.mp).querySelector('a').getAttribute('href') : '') || '';
      const li = inp(col.local);
      linhas.push({
        codigo: m ? m[1] : null, descricao: m ? m[2] : nomeMp, itemFilial: Number((href.match(/id=(\d+)/) || [])[1]) || null, unidade: txt(col.un),
        local: li ? li.value : '', localHabilitado: li ? !li.disabled : null,
        perdas: inp(col.perdas) ? n(inp(col.perdas).value) : null, composicao: n(txt(col.comp)), baixar: n(txt(col.baixar)),
        totalBaixar: inp(col.total) ? n(inp(col.total).value) : n(txt(col.total)), custo: n(txt(col.custo >= 0 ? col.custo : col.custoAq)), custoTotal: n(txt(col.custoTotal)),
        saldo1: n(txt(col.s1)), saldo2: n(txt(col.s2)),
      });
    });
    return { formula: nome ? { nome: clean(nome.innerText), tipo: tipo ? clean(tipo.innerText) : '' } : null, linhas, cabecalhos: heads };
  });
}

// Clica Salvar e junta tudo que aparecer (toasts somem rápido; o servidor pode demorar): { status, toasts, dialogos }
async function clicarSalvar(t) {
  const { p, tela } = t;
  const rede = require('../../../motor/lib/rede');
  await tela.fecharToasts(p).catch(() => {});
  const btn = p.locator('button[title=Salvar]').first();
  if (await btn.isDisabled()) return { status: 'desabilitado', toasts: [], dialogos: [] };
  await btn.click();
  const vistos = new Set(); let dialogos = []; const t0 = Date.now(); let ocioso = 0;
  while (Date.now() - t0 < 90000) {
    (await tela.toasts(p)).forEach((x) => vistos.add(x));
    dialogos = await tela.textoDialogos(p);
    if (vistos.size || dialogos.length) break;
    if (Date.now() - t0 > 1500 && !rede.pendentes(p, 0).length) { ocioso++; if (ocioso > 8) break; } else ocioso = 0;
    await tela.esperar(p, 200);
  }
  await tela.pronto(p, 600);
  (await tela.toasts(p)).forEach((x) => vistos.add(x));
  const toasts = [...vistos];
  return { status: toasts.some((x) => /salvo com sucesso/i.test(x)) ? 'salvo' : 'recusado', toasts, dialogos };
}

// Avisos que aparecem logo depois de uma ação (junta durante `ms`)
async function juntarAvisos(t, ms = 2500) {
  const vistos = new Set(); const t0 = Date.now();
  while (Date.now() - t0 < ms) { (await t.tela.toasts(t.p)).forEach((x) => vistos.add(x)); await t.tela.esperar(t.p, 150); }
  return [...vistos];
}

async function ultimoId(t) { return Number(await t.banco.valor('select coalesce(max(ID_PRODUCAO_INTERNA_PONTAMENTO_PRODUCAO),0) from PRODUCAO_INTERNA_APONTAMENTO_PRODUCAO')); }

module.exports = { ROTA, FORM, QTD, DATA, num, dataBr, abrirNovo, abrirForm, campo, lerCampos, lerCards, lerCardVinculo, lerMP, clicarSalvar, juntarAvisos, ultimoId };
