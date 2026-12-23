// Ajudantes do pagamento em CARTÃO (cobrança MANUAL) no diálogo "Acerto Financeiro" — não vira passo.
// Vale para Lançamentos Financeiros, Baixa de Duplicatas e demais telas com o mesmo diálogo.
// Fluxo da tela: aba "Cartão" › Cobrança Manual › Crédito/Débito › À Vista/Parcelado (+ Número de Parcelas) › Operadora e Bandeira (pela seta,
// só habilitam depois de escolher Manual) › NSU › Código Autorização › Adicionar › Salvar (da forma) › Concluir.
// Os toasts/diálogos de aviso somem rápido: o observador de _tef.js (window.__tefMsgs) guarda todos, com a severidade.
const tela = require('../motor/lib/tela');
const tef = require('./_tef');

const limpo = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Resolve o cartão (id ou descrição) pelo banco e descobre operadora/bandeira lendo o cadastro na tela (o banco só guarda ids).
// → { id, descricao, tipo: 'CREDITO'|'DEBITO', operadora, bandeira }.  Navega para o cadastro do cartão (chamar ANTES de abrir o lançamento).
async function resolverCartao(t, { cartao, operadora, bandeira }) {
  const linha = await t.banco.linha(/^\d+$/.test(String(cartao))
    ? 'select ID_CARTAO, DESCRICAO, TIPO_CARTAO from CARTAO where ID_CARTAO = ?'
    : 'select ID_CARTAO, DESCRICAO, TIPO_CARTAO from CARTAO where DESCRICAO = ?', [cartao]);
  if (!linha) throw new Error(`cartão "${cartao}" não existe no banco`);
  const out = { id: linha.ID_CARTAO, descricao: linha.DESCRICAO, tipo: linha.TIPO_CARTAO, operadora, bandeira };
  if (!operadora || !bandeira) {
    const c = await t.passos.cadastros.cartao.lerCartao({ cartao: out.id });
    out.operadora = operadora || c.operadora; out.bandeira = bandeira || c.bandeira;
  }
  return out;
}

// Escolhe a opção de um autocomplete com seta (Operadora/Bandeira) pelo texto exato.
async function escolherPelaSeta(t, dlg, id, texto) {
  const { p } = t;
  const pa = dlg.locator('p-autocomplete#' + id);
  const btn = pa.locator('button').first();
  if (await btn.isDisabled()) throw new Error(`campo ${id} desabilitado no acerto do Cartão`);
  await btn.click(); await tela.pronto(p, 800);
  const ops = p.locator('.p-autocomplete-panel:visible li');
  const textos = (await ops.allInnerTexts()).map(limpo);
  const i = textos.findIndex((x) => x === texto);
  if (i < 0) throw new Error(`${id} "${texto}" não está na lista (opções: ${textos.join(' | ') || 'nenhuma'})`);
  await ops.nth(i).click(); await tela.pronto(p, 600);
}

// Mensagens (toast/diálogo) vistas desde o índice `de` do observador. → [{tipo, classe, texto}]
// (o próprio diálogo "Acerto Financeiro" que o observador também guarda é ruído e não entra)
async function mensagensDesde(p, de) { return (await tef.mensagens(p)).slice(de).filter((m) => !(m.tipo === 'dialogo' && /^Acerto Financeiro/.test(m.texto))).map((m) => ({ tipo: m.tipo, classe: m.classe, texto: m.texto })); }
const textos = (ms) => ms.map((m) => m.texto);

// No diálogo do acerto: preenche o Cartão (Manual) e clica Adicionar. args: { tipo, parcelas (1 = à vista), operadora, bandeira, nsu, autorizacao, valor? }
// → { adicionado, textoAntesDeAdicionar/textoDepoisDeAdicionar (texto inteiro do acerto), mensagens (todas), avisoAoInformarParcelas (ao sair do campo Número de Parcelas), mensagensAoAdicionar (só do clique em Adicionar), cartoesAdicionados (texto da área "Cartões Adicionados") }
async function adicionarCartaoManual(t, dlg, a) {
  const { p } = t;
  const m0 = (await tef.mensagens(p)).length;
  await dlg.getByText('Cartão', { exact: true }).first().click(); await tela.pronto(p, 1200);
  await dlg.locator('label').filter({ hasText: /^\s*Manual\s*$/ }).first().click(); await tela.pronto(p, 600);
  const rot = a.tipo === 'DEBITO' ? 'Débito' : 'Crédito';
  await dlg.locator('label').filter({ hasText: new RegExp(`^\\s*${rot}\\s*$`) }).first().click(); await tela.pronto(p, 500);
  const parcelado = Number(a.parcelas || 1) > 1;
  await dlg.locator('label').filter({ hasText: parcelado ? /^\s*Parcelado\s*$/ : /^\s*À Vista\s*$/ }).first().click(); await tela.pronto(p, 500);
  if (a.valor !== undefined) await tela.digitar(p, dlg.locator('input#valor'), tela.moeda(a.valor));
  let avisoAoInformarParcelas = [];
  if (parcelado) {
    const mp = (await tef.mensagens(p)).length;
    await tela.digitar(p, dlg.locator('input#numeroParcelas'), String(a.parcelas)); await tela.pronto(p, 1000);
    avisoAoInformarParcelas = await mensagensDesde(p, mp);   // o aviso de faixa pode vir já ao sair do campo
  }
  await escolherPelaSeta(t, dlg, 'operadora', a.operadora);
  await escolherPelaSeta(t, dlg, 'bandeira', a.bandeira);
  await tela.digitar(p, dlg.locator('input#nsu'), a.nsu || String(Date.now()).slice(-9));
  await tela.digitar(p, dlg.locator('input#codigoAutorizacao'), a.autorizacao || String(Date.now()).slice(-6));
  const add = dlg.getByRole('button', { name: 'Adicionar', exact: true }).last();
  if (await add.isDisabled()) throw new Error('botão Adicionar do Cartão desabilitado (acerto: ' + limpo(await dlg.innerText()).slice(0, 400) + ')');
  const textoAntesDeAdicionar = limpo(await dlg.innerText());   // o que o acerto exibe com o cartão preenchido, antes do Adicionar
  const mAdd = (await tef.mensagens(p)).length;
  await add.click(); await tela.pronto(p, 1500);
  const mensagensAoAdicionar = await mensagensDesde(p, mAdd);
  const cartoes = limpo(((await dlg.innerText()).match(/Cart[õo]es Adicionados[\s\S]{0,400}/) || [''])[0]);
  const mensagens = await mensagensDesde(p, m0);
  // linha nova em "Cartões Adicionados" = o texto da área tem algo além do botão Adicionar/Resumo
  return { adicionado: !/Cart[õo]es Adicionados\s*(Adicionar\s*)?Resumo/.test(cartoes), mensagens, avisoAoInformarParcelas, mensagensAoAdicionar, cartoesAdicionados: cartoes,
    textoAntesDeAdicionar, textoDepoisDeAdicionar: limpo(await dlg.innerText()) };
}

// Salvar (da forma) e Concluir do acerto, devolvendo as mensagens de cada etapa. → { etapas: [{etapa, mensagens}], fechou }
async function salvarEConcluirCartao(t, dlg) {
  const { p } = t;
  const etapas = [];
  const sf = dlg.getByRole('button', { name: 'Salvar', exact: true }).first();
  let m0 = (await tef.mensagens(p)).length;
  if ((await sf.count()) && (await sf.isVisible()) && (await sf.isEnabled())) { await sf.click(); await tela.pronto(p, 1500); etapas.push({ etapa: 'Salvar da forma Cartão', mensagens: await mensagensDesde(p, m0) }); }
  else etapas.push({ etapa: 'Salvar da forma Cartão', mensagens: [], observacao: 'botão Salvar da forma indisponível/desabilitado' });
  m0 = (await tef.mensagens(p)).length;
  const resumo = limpo(((await dlg.innerText().catch(() => '')).match(/Resumo[\s\S]{0,300}/) || [''])[0]);
  const conc = dlg.getByRole('button', { name: 'Concluir', exact: true }).first();
  if (await conc.isDisabled()) { etapas.push({ etapa: 'Concluir', mensagens: [], observacao: 'botão Concluir desabilitado', resumo }); return { etapas, fechou: false }; }
  await conc.click(); await tela.pronto(p, 2000, { limite: 180000 });
  etapas.push({ etapa: 'Concluir', mensagens: await mensagensDesde(p, m0), resumo });
  return { etapas, fechou: !(await dlg.isVisible().catch(() => false)) };
}

module.exports = { limpo, resolverCartao, adicionarCartaoManual, salvarEConcluirCartao, mensagensDesde, textos };
