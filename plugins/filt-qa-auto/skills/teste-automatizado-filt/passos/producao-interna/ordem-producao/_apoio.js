// Tela: Processos › Produção Interna › Ordem de Produção (/producao-interna/ordem-producao, form /form?id=<ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO>)
// Ajudantes dos cenários desta tela (não é cenário).

const ROTA = '/producao-interna/ordem-producao';
const FORM = 'app-ordem-producao-form';

// "1.234,500" -> 1234.5
const num = (s) => { const x = String(s == null ? '' : s).replace(/\s/g, '').replace(/\./g, '').replace(',', '.'); return x === '' || isNaN(Number(x)) ? null : Number(x); };

// Saldo atual de um item por local e tipo de saldo: SALDO_FINAL da última linha de ESTOQUE_SALDO (DATA_SALDO desc, ID desc). Sem linha = 0.
// tipo: ID_TIPO_SALDO_ESTOQUE (1, 2, 12...). filial: padrão 1.
async function saldoAtual(t, { itemFilial, local, tipo, filial = 1 }) {
  const v = await t.banco.valor(
    'select SALDO_FINAL from ESTOQUE_SALDO where ID_FILIAL = ? and ID_ITEM_FILIAL = ? and ID_LOCAL_ESTOQUE = ? and ID_TIPO_SALDO_ESTOQUE = ? order by DATA_SALDO desc, ID_ESTOQUE_SALDO desc limit 1',
    [filial, itemFilial, local, tipo]);
  return v == null ? 0 : Number(v);
}

// Todos os saldos do item: { 'local/tipo': saldo } (última linha de cada local/tipo).
async function saldosDoItem(t, { itemFilial, filial = 1 }) {
  const ls = await t.banco.consultar(
    'select s.ID_LOCAL_ESTOQUE l, s.ID_TIPO_SALDO_ESTOQUE ti, s.SALDO_FINAL v from ESTOQUE_SALDO s ' +
    'where s.ID_FILIAL = ? and s.ID_ITEM_FILIAL = ? and s.ID_ESTOQUE_SALDO = (select x.ID_ESTOQUE_SALDO from ESTOQUE_SALDO x ' +
    'where x.ID_FILIAL = s.ID_FILIAL and x.ID_ITEM_FILIAL = s.ID_ITEM_FILIAL and x.ID_LOCAL_ESTOQUE = s.ID_LOCAL_ESTOQUE and x.ID_TIPO_SALDO_ESTOQUE <=> s.ID_TIPO_SALDO_ESTOQUE ' +
    'order by x.DATA_SALDO desc, x.ID_ESTOQUE_SALDO desc limit 1)', [filial, itemFilial]);
  const out = {};
  for (const l of ls) out[`${l.l}/${l.ti}`] = Number(l.v);
  return out;
}

const dataBr = (dias = 0) => { const d = new Date(); d.setDate(d.getDate() + dias); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); };

async function abrirNova(t) { await t.tela.abrir(t.p, ROTA + '/form'); }
async function abrirForm(t, id) {
  await t.tela.abrir(t.p, ROTA + '/form?id=' + id);
  await t.p.locator(FORM).waitFor({ timeout: 30000 });
  await t.tela.pronto(t.p, 800);
}

// Linhas do subcard Matéria-prima como estão na tela.
async function lerLinhas(t) {
  const { p, tela } = t;
  const linhas = await p.locator(FORM + ' table:not(.tabela-itens) tbody.p-datatable-tbody tr').all();
  const out = [];
  for (const tr of linhas) {
    const tds = await tr.locator('td').all();
    if (tds.length < 8) continue;
    const href = (await tds[0].locator('a').first().getAttribute('href').catch(() => '')) || '';
    const txt = async (i) => tela.limpo(await tds[i].innerText());
    const nome = await txt(0);
    const m = nome.match(/^(\d+)\s*-\s*(.*)$/);
    out.push({
      codigo: m ? m[1] : null, descricao: m ? m[2] : nome, itemFilial: Number((href.match(/id=(\d+)/) || [])[1]) || null,
      unidade: await txt(1), local: await tds[2].locator('input').first().inputValue().catch(() => ''),
      composicao: num(await txt(3)), baixar: num(await txt(4)), custoMedio: num(await txt(5)), custoTotal: num(await txt(6)), saldo: num(await txt(7)),
    });
  }
  return out;
}

// O Salvar do formulário: devolve { status, toasts, dialogos }.
// status: 'salvo' (toast "Salvo com sucesso") | 'recusado' (outro aviso ou nenhum) | 'desabilitado' (o botão Salvar está desabilitado: não clica).
// O servidor às vezes demora mais de 20 s para responder e o toast some rápido: confere a cada 200 ms (até 90 s) e junta tudo que apareceu.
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
    if (Date.now() - t0 > 1500 && !rede.pendentes(p, 0).length) { ocioso++; if (ocioso > 8) break; } else ocioso = 0;   // ~1,6 s sem chamada aberta e sem aviso
    await tela.esperar(p, 200);
  }
  await tela.pronto(p, 600);
  (await tela.toasts(p)).forEach((x) => vistos.add(x));
  const toasts = [...vistos];
  return { status: toasts.some((x) => /salvo com sucesso/i.test(x)) ? 'salvo' : 'recusado', toasts, dialogos };
}

// Ação do menu ⋮ do formulário aberto (Editar, Fechar ordem, Cancelar, Imprimir, Excluir). Sem opção: só lista.
async function menu(t, opcao) {
  const { p, tela } = t;
  await p.locator('.btn-menu-header:visible').first().click(); await tela.esperar(p, 700);
  const itens = p.locator('.dropdown-menu.show a.dropdown-item');
  const textos = (await itens.allInnerTexts()).map(tela.limpo).filter(Boolean);
  if (!opcao) { await p.keyboard.press('Escape'); await tela.esperar(p, 300); return textos; }
  const i = textos.findIndex((x) => x === opcao);
  if (i < 0) { await p.keyboard.press('Escape'); await tela.esperar(p, 300); return { textos, achou: false }; }
  await itens.nth(i).click(); await tela.pronto(p, 800);
  return { textos, achou: true };
}

module.exports = { ROTA, FORM, num, saldoAtual, saldosDoItem, dataBr, abrirNova, abrirForm, lerLinhas, clicarSalvar, menu };
