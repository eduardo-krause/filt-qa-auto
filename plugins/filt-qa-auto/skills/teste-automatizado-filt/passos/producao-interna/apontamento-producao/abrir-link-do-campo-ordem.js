// Tela: Processos › Produção Interna › Apontamento de Produção — link "Abrir Cadastro" ao lado do campo Ordem de produção
const ap = require('./_apoio');

module.exports = {
  // Clica o link (na tela aberta; novo: true abre apontamento novo antes). Se abrir outra aba, lê dela e fecha.
  // → { href, novaAba, url (caminho+query de onde caiu), cabecalho (texto do topo da tela aberta), temFormulario, temListagem, idNaUrl }
  async abrirLinkDoCampoOrdem(t, { novo = false } = {}) {
    const { p, tela } = t;
    if (novo) await ap.abrirNovo(t);
    const link = p.locator('.form-group:has(input#ordemProducao) a.link-cadastroRapido').first();
    const href = await link.getAttribute('href').catch(() => null);
    const ctx = p.context();
    const nova = ctx.waitForEvent('page', { timeout: 6000 }).catch(() => null);
    const urlAntes = p.url();
    await link.click();
    const p2 = await nova;
    const alvo = p2 || p;
    if (p2) { await p2.waitForLoadState('domcontentloaded').catch(() => {}); await tela.pronto(p2, 1500).catch(() => {}); } else await tela.pronto(p, 1500);
    await alvo.locator('header-form, app-grid').first().waitFor({ timeout: 20000 }).catch(() => {});
    const u = new URL(alvo.url());
    const cabecalho = tela.limpo(await alvo.locator('header-form, app-grid').first().innerText().catch(() => '')).slice(0, 120);
    const temFormulario = (await alvo.locator('form#form, app-ordem-producao-form, app-apontamento-producao-form').count()) > 0; const temListagem = (await alvo.locator('app-grid').count()) > 0;
    const out = { href, novaAba: !!p2, url: u.pathname + u.search, cabecalho, temFormulario, temListagem, idNaUrl: Number((u.search.match(/id=(\d+)/) || [])[1]) || null };
    if (p2) { await p2.close().catch(() => {}); await p.bringToFront(); }
    else if (p.url() !== urlAntes) await tela.abrir(p, ap.ROTA + '/form');
    return out;
  },
};
