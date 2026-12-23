// Tela: Processos › Financeiro › Recebimento Cartões (/financeiro/recebimento-cartao) — ajudantes dos cenários desta tela (não é cenário)
// Fluxo: tela de indicadores › "Acertar Cartões" › painel Filtros: Estabelecimento (já vem a filial logada), Administradora (libera as datas),
// Data Vencimento (preencher a FINAL antes da inicial), tabela Cartões (marcar o cartão) › Filtrar › grade "Cartões a Receber" (marcar linha › Baixar › Sim).
const tela = require('../../../motor/lib/tela');
const tef = require('../../_tef');

const ROTA = '/financeiro/recebimento-cartao';
const num = (s) => { const x = parseFloat(String(s).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')); return isNaN(x) ? null : x; };
const GRADE = 'p-table:has(th:has-text("Documento Origem")) tbody tr.table-body-line';

// Cartão (id ou descrição) e administradora (nome da pessoa do cartão) pelo banco.
async function resolverCartao(t, cartao) {
  const l = await t.banco.linha(`select c.ID_CARTAO, c.DESCRICAO, c.TIPO_CARTAO, c.ID_PESSOA, p.NOME as ADMINISTRADORA from CARTAO c left join PESSOA p on p.ID_PESSOA = c.ID_PESSOA
      where ${/^\d+$/.test(String(cartao)) ? 'c.ID_CARTAO = ?' : 'c.DESCRICAO = ?'}`, [cartao]);
  if (!l) throw new Error(`cartão "${cartao}" não existe no banco`);
  return { id: l.ID_CARTAO, descricao: l.DESCRICAO, tipo: l.TIPO_CARTAO, administradora: l.ADMINISTRADORA };
}

// Abre a tela, preenche o painel de filtros e clica Filtrar. args: { cartao, administradora?, vencimentoInicial?, vencimentoFinal?, dataBaixa? }
// → { cartao: {id, descricao, tipo, administradora}, mensagens: [{tipo, classe, texto}] } (a grade fica na tela; o painel é fechado)
async function filtrar(t, a) {
  const { p } = t;
  const c = await resolverCartao(t, a.cartao);
  const adm = a.administradora || c.administradora;
  const ano = new Date().getFullYear();
  const abrirPainel = async () => {
    await tela.abrir(p, ROTA);
    await tela.semLoader(p);
    await tef.observarMensagens(p);
    await tela.botao(p, 'Acertar Cartões', { noDialogo: false });
    await tela.pronto(p, 800);
  };
  await abrirPainel();
  // ATENÇÃO (NMTZ-12451): logo depois de trocar/confirmar a filial a tela às vezes abre com o toast "Filial com id nulo" (GET /api/fiscal/filial/undefined) e o painel Filtros vem sem
  // Estabelecimento/Administradora. Isso NÃO é escondido: cada tentativa fica anotada; recarrega (F5) e espera 30 s entre as tentativas (até 4), como o usuário faria.
  const painelOk = async () => p.locator('.p-sidebar:visible input#administradora').isVisible().catch(() => false);
  const t0 = Date.now();
  for (let k = 1; k <= 4 && !(await painelOk()); k++) {
    const ts = await tela.toasts(p).catch(() => []);
    t.anotar(`ATENÇÃO: Recebimento Cartões abriu sem o campo Administradora no painel Filtros (toasts: ${JSON.stringify(ts)}); tentativa ${k} de recarregar a tela depois de ${Math.round((Date.now() - t0) / 1000)} s.`);
    await tela.esperar(p, 30000);
    await abrirPainel();
  }
  const sb = p.locator('.p-sidebar:visible');
  await tela.autocomplete(p, sb.locator('input#administradora'), adm.slice(0, 8), adm);
  await tela.data(p, sb.locator('input#dataEmissaoFinal'), a.vencimentoFinal || `31/12/${ano + 2}`);        // a final primeiro
  await tela.data(p, sb.locator('input#dataEmissaoInicial'), a.vencimentoInicial || `01/01/${ano - 1}`);
  if (a.dataBaixa) await tela.data(p, sb.locator('input#dataBaixa'), a.dataBaixa);
  await tela.pronto(p, 1200);
  const linha = sb.locator('#cartoes tbody tr').filter({ has: p.locator('td', { hasText: new RegExp('^\\s*' + c.id + '\\s*$') }) }).first();
  if (!(await linha.count())) throw new Error(`cartão ${c.id} (${c.descricao}) não aparece na lista de Cartões do filtro (tem: ${(await sb.locator('#cartoes tbody tr').allInnerTexts()).map(tela.limpo).join(' | ') || 'nenhum'}) — sem parcelas pendentes para essa administradora/período?`);
  await linha.locator('.p-checkbox-box').first().click(); await tela.pronto(p, 500);
  const m0 = (await tef.mensagens(p)).length;
  await sb.getByRole('button', { name: 'Filtrar', exact: true }).click(); await tela.pronto(p, 2000);
  await tela.confirmar(p, ['Sim']);   // (sem datas pede confirmação; com datas não aparece)
  await tela.pronto(p, 800);
  if (await p.locator('.p-sidebar:visible').count()) { await p.keyboard.press('Escape'); await tela.pronto(p, 500); }
  const mensagens = (await tef.mensagens(p)).slice(m0).map((m) => ({ tipo: m.tipo, classe: m.classe, texto: m.texto }));
  return { cartao: c, mensagens };
}

// Linhas da grade "Cartões a Receber" como objetos (lidas da tela). indice = posição 1-based na grade.
async function lerGrade(t) {
  const { p } = t;
  const trs = p.locator(GRADE);
  const n = await trs.count();
  const out = [];
  for (let i = 0; i < n; i++) {
    const tr = trs.nth(i);
    const tds = (await tr.locator('td').allInnerTexts()).map(tela.limpo);
    const idDoc = await tr.locator('input[id^=desconto]').first().getAttribute('id').then((x) => (x ? Number(x.replace('desconto', '')) : null)).catch(() => null);
    const link = tr.locator('td a').first();
    out.push({
      indice: i + 1, idDocumento: idDoc, cartao: tds[1], tipoCartao: tds[2], dataVenda: tds[3], documentoOrigem: tds[4], nsu: tds[5], codigoAutorizacao: tds[6],
      vencimento: tds[7], parcela: Number(tds[8]), valorBruto: num(tds[9]), percentualTaxaTexto: tds[10], percentualTaxa: parseFloat(String(tds[10]).replace(',', '.')),   // a tela mostra '3.6 %' (ponto), não '3,60 %'
       valorTaxa: num(tds[11]), valorLiquido: num(tds[12]),
      desconto: await tr.locator('input[id^=desconto]').first().inputValue().catch(() => null), acrescimo: await tr.locator('input[id^=acrescimo]').first().inputValue().catch(() => null),
      linkDocumentoOrigem: (await link.count()) ? await link.getAttribute('href').catch(() => null) : null,
    });
  }
  return out;
}

module.exports = { ROTA, GRADE, num, resolverCartao, filtrar, lerGrade };
