// Ajudantes do pagamento por TEF (Cartão › Cobrança TEF) no diálogo "Acerto Financeiro" — não vira passo.
// Vale para Baixa de Duplicatas, Adiantamentos e Lançamentos Financeiros: Cartão › label "TEF" › label "Débito"/"Crédito" ›
// Adicionar (envia ao Bridge/SiTef; quem aprova é o PinPad ou o simulador) → toast "Pagamento realizado com sucesso!" e linha em
// "Cartões Adicionados" › Salvar (da forma) › Concluir.
// Os toasts de erro somem rápido: um MutationObserver guarda TODOS (com a severidade: success/info/warn/error) em window.__tefMsgs.
const tela = require('../motor/lib/tela');
const rede = require('../motor/lib/rede');

const limpo = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// Liga o observador de toasts/diálogos na página (idempotente por carregamento de página).
async function observarMensagens(p) {
  await p.evaluate(() => {
    if (window.__tefObs) return;
    window.__tefMsgs = [];
    const vistos = new WeakMap();   // nó → textos já guardados (o mesmo texto num toast NOVO conta de novo)
    const guarda = (tipo, classe, texto, no) => {
      texto = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 700);
      if (!texto) return;
      const ja = vistos.get(no) || new Set();
      if (ja.has(texto) || (tipo === 'dialogo' && window.__tefMsgs.some((m) => m.tipo === tipo && m.texto === texto))) return;
      ja.add(texto); vistos.set(no, ja);
      window.__tefMsgs.push({ tipo, classe, texto, em: Date.now() });
    };
    const ler = (n) => {
      if (!n || n.nodeType !== 1) return;
      const toasts = n.matches('.p-toast-message') ? [n] : [...n.querySelectorAll('.p-toast-message')];
      for (const x of toasts) {
        const c = (String(x.className).match(/p-toast-message-(success|info|warn|error)/) || [])[1] || String(x.className);
        guarda('toast', c, x.innerText, x);
      }
      const dlgs = n.matches('.p-dialog, [role=alertdialog], .p-confirm-dialog') ? [n] : [...n.querySelectorAll('.p-dialog, [role=alertdialog], .p-confirm-dialog')];
      for (const d of dlgs) guarda('dialogo', '', d.innerText, d);
    };
    window.__tefObs = new MutationObserver((ms) => {
      for (const m of ms) for (const n of m.addedNodes) { ler(n); setTimeout(() => ler(n), 80); setTimeout(() => ler(n), 600); }
    });
    window.__tefObs.observe(document.body, { childList: true, subtree: true });
    // coleta periódica: pega texto que entra depois do nó (Angular desenha o conteúdo do toast em seguida)
    window.__tefInt = setInterval(() => ler(document.body), 300);
  });
}

async function mensagens(p) { return p.evaluate(() => (window.__tefMsgs || []).slice()).catch(() => []); }

// No diálogo do acerto já aberto: Cartão › TEF › Débito/Crédito › Adicionar e espera a aprovação.
// devolve { aprovado, cartoes: texto de "Cartões Adicionados", mensagens }
async function adicionarCartaoTef(t, dlg, { tipo = 'DEBITO', espera = 60000 } = {}) {
  const { p } = t;
  await dlg.getByText('Cartão', { exact: true }).first().click(); await tela.pronto(p, 1200);
  const lTef = dlg.locator('label').filter({ hasText: /^\s*TEF\s*$/ }).first();
  if (!(await lTef.count())) throw new Error(`forma Cartão sem a opção "TEF" no acerto (texto: ${limpo(await dlg.innerText()).slice(0, 300)})`);
  await lTef.click(); await tela.pronto(p, 800);
  const rot = tipo === 'CREDITO' ? 'Crédito' : 'Débito';
  const lTipo = dlg.locator('label').filter({ hasText: new RegExp(`^\\s*${rot}\\s*$`) }).first();
  if (!(await lTipo.count())) throw new Error(`forma Cartão/TEF sem a opção "${rot}"`);
  await lTipo.click(); await tela.pronto(p, 600);
  const add = dlg.getByRole('button', { name: 'Adicionar', exact: true }).last();
  if (await add.isDisabled()) throw new Error('botão Adicionar do Cartão/TEF desabilitado (texto: ' + limpo(await dlg.innerText()).slice(0, 300) + ')');
  await add.click();
  // espera o retorno do TEF: toast de sucesso, de erro, ou linha nova em Cartões Adicionados
  const t0 = Date.now(); let aprovado = false; let erro = null;
  while (Date.now() - t0 < espera) {
    const ms = await mensagens(p);
    if (ms.some((m) => m.tipo === 'toast' && /Pagamento realizado com sucesso|Transação aprovada com sucesso/i.test(m.texto))) { aprovado = true; break; }   // o texto vem do retorno do TEF (simulador novo: "Transação aprovada com sucesso.")
    erro = ms.find((m) => m.tipo === 'toast' && /error|warn/.test(m.classe));
    if (erro) break;
    await p.waitForTimeout(500);
  }
  await tela.pronto(p, 1000);
  const cartoes = limpo(((await dlg.innerText()).match(/Cart[õo]es Adicionados[\s\S]{0,400}/) || [''])[0]);
  return { aprovado, erro: erro ? erro.texto : null, cartoes, mensagens: await mensagens(p) };
}

// Salvar (da forma) › Concluir do acerto, esperando a tela terminar (o Concluir emite a NFC-e: pode demorar).
// devolve { resumo, fechou }
async function salvarEConcluir(t, dlg, { limite = 180000 } = {}) {
  const { p } = t;
  const sf = dlg.getByRole('button', { name: 'Salvar', exact: true }).first();
  if ((await sf.count()) && (await sf.isVisible()) && (await sf.isEnabled())) { await sf.click(); await tela.pronto(p, 1500); }
  const resumo = limpo(((await dlg.innerText().catch(() => '')).match(/Resumo[\s\S]{0,400}/) || [''])[0]);
  await dlg.getByRole('button', { name: 'Concluir', exact: true }).first().click();
  await tela.pronto(p, 2000, { limite });
  // NFC-e pode responder depois que a tela "acalma": espera mais um pouco por uma mensagem de fim
  for (let i = 0; i < 20; i++) {
    const ms = await mensagens(p);
    if (ms.some((m) => /Recibo|sucesso|Erro|Rejei/i.test(m.texto) && m.em > Date.now() - 120000)) break;
    await p.waitForTimeout(1000);
  }
  await tela.pronto(p, 1500, { limite });
  return { resumo };
}

// Diálogo "Recibo — Deseja imprimir o recibo?" → Não. devolve true se apareceu.
async function responderRecibo(p, resposta = 'Não') {
  for (let i = 0; i < 10; i++) {
    const d = p.locator('.p-dialog:visible, [role=alertdialog]:visible, .p-confirm-dialog:visible').filter({ hasText: /recibo/i }).last();
    if (await d.count()) {
      // "Recibo — Deseja imprimir o recibo? Sim/Não" ou "Salvo com sucesso — Imprimir Recibo/Fechar"
      const b = d.getByRole('button', { name: resposta, exact: true });
      if (await b.count()) await b.first().click(); else await d.getByRole('button', { name: 'Fechar', exact: true }).first().click();
      await tela.pronto(p, 800); return true;
    }
    await p.waitForTimeout(500);
  }
  return false;
}

// Cupom TEF (NFC-e) e pagamentos TEF gravados depois dos ids informados.
async function lerCupomEPagamento(t, { nfDesde, dfDesde, pessoaId }) {
  const cupons = await t.banco.consultar(`select n.ID_NOTA_FISCAL, n.NUMERO_DOCUMENTO, n.SERIE, n.ID_MODELO_DOCUMENTO, n.ID_SITUACAO_DOCUMENTO, n.VALOR_TOTAL_CONTABIL,
      n.ID_PESSOA, n.ID_FILIAL, e.STATUS, e.DESCRICAO_STATUS, e.AMBIENTE
    from NOTA_FISCAL n left join NOTA_FISCAL_ELETRONICA e on e.ID_NOTA_FISCAL = n.ID_NOTA_FISCAL
    where n.ID_NOTA_FISCAL > ? and n.EH_CUPOM_TEF = 1 ${pessoaId ? 'and n.ID_PESSOA = ?' : ''} order by n.ID_NOTA_FISCAL`, pessoaId ? [nfDesde, pessoaId] : [nfDesde]);
  const pagamentos = await t.banco.consultar(`select ID_DOCUMENTO_FINANCEIRO, NUMERO_DOCUMENTO, TIPO_DOCUMENTO_FINANCEIRO, STATUS, VALOR_DOCUMENTO_FINANCEIRO, ID_PAGAMENTO_TEF, ID_DOCUMENTO_FINANCEIRO_PAI
    from DOCUMENTO_FINANCEIRO where ID_DOCUMENTO_FINANCEIRO > ? and EH_PAGAMENTO_TEF = 1 ${pessoaId ? 'and ID_PESSOA = ?' : ''} order by ID_DOCUMENTO_FINANCEIRO`, pessoaId ? [dfDesde, pessoaId] : [dfDesde]);
  return { cupons, pagamentos };
}

// Espera o cupom TEF ganhar STATUS na NOTA_FISCAL_ELETRONICA (autorização é assíncrona). → cupons
async function esperarCupom(t, args, ms = 90000) {
  let r;
  for (const t0 = Date.now(); Date.now() - t0 < ms; await t.p.waitForTimeout(3000)) {
    r = await lerCupomEPagamento(t, args);
    if (r.cupons.length && r.cupons.every((c) => c.STATUS)) break;
  }
  return r;
}

const marcos = async (t) => ({
  nfDesde: Number(await t.banco.valor('select coalesce(max(ID_NOTA_FISCAL),0) from NOTA_FISCAL')) || 0,
  dfDesde: Number(await t.banco.valor('select coalesce(max(ID_DOCUMENTO_FINANCEIRO),0) from DOCUMENTO_FINANCEIRO')) || 0,
});

const errosApi = (p, desde) => rede.errosDesde(p, desde);

module.exports = { limpo, observarMensagens, mensagens, adicionarCartaoTef, salvarEConcluir, responderRecibo, lerCupomEPagamento, esperarCupom, marcos, errosApi };
