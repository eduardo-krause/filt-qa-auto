// Tela: Financeiro › Adiantamentos (/financeiro/adiantamentos/form) — troca o tipo (Pagar/Receber) do adiantamento ainda sem documento financeiro informado.
// args: { para: 'Pagar' | 'Receber' (rótulo do radio; padrão: o que NÃO está marcado) }
// devolve { alvo (rótulo clicado), antes, depois (rótulo marcado), radios: [rótulos], mensagens (toasts/diálogos vistos), errosPagina (exceções JS não tratadas e console.error), errosApi }
// NÃO esconde erro: devolve o que a tela mostrou e o que o navegador registrou.
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');
const cartaoAcerto = require('../../_cartao-acerto');

module.exports = {
  async trocarTipoDoAdiantamento(t, a = {}) {
    const { p, tela } = t;
    const ini = Date.now();
    const errosPagina = [];
    const onErr = (e) => errosPagina.push('pageerror: ' + String(e && e.message || e).slice(0, 400));
    const onCons = (m) => { if (m.type() === 'error') errosPagina.push('console.error: ' + m.text().slice(0, 400)); };
    await tela.abrir(p, '/financeiro/adiantamentos/form');
    await p.locator('input#pessoa').waitFor({ timeout: 60000 });
    await tef.observarMensagens(p);
    p.on('pageerror', onErr); p.on('console', onCons);
    try {
      const marcado = async () => p.evaluate(() => { const r = [...document.querySelectorAll('p-radiobutton, p-radioButton')].map((x) => ({ rot: (x.innerText || '').replace(/\s+/g, ' ').trim(), on: !!x.querySelector('input:checked') })); return r; });
      const antes = await marcado();
      const alvo = a.para ? antes.find((x) => new RegExp('^' + a.para + '$', 'i').test(x.rot)) : antes.find((x) => !x.on);
      if (!alvo) throw new Error('radio do tipo do adiantamento não encontrado (radios: ' + JSON.stringify(antes) + ')');
      const m0 = (await tef.mensagens(p)).length;
      await p.locator('p-radiobutton, p-radioButton').filter({ hasText: new RegExp('^\\s*' + alvo.rot + '\\s*$') }).first().click();
      await tela.pronto(p, 2500);
      const depois = await marcado();
      return { alvo: alvo.rot, antes: (antes.find((x) => x.on) || {}).rot || null, depois: (depois.find((x) => x.on) || {}).rot || null, radios: antes.map((x) => x.rot),
        mensagens: (await cartaoAcerto.mensagensDesde(p, m0)).map((m) => m.texto), toastsNaTela: await tela.toasts(p), errosPagina, errosApi: rede.errosDesde(p, ini).slice(-10) };
    } finally { p.off('pageerror', onErr); p.off('console', onCons); }
  },
};
