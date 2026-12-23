// Tela: Processos › Produção Interna › Ordem de Produção — clicar o código ou o item de uma linha do card Apontamentos vinculados
module.exports = {
  // args: { linha = 0, coluna = 'codigo' | 'item' }. Se abrir outra aba, lê dela e fecha. A ordem precisa estar aberta na tela.
  // → { novaAba, url (caminho+query), cabecalho, temFormulario, temListagem, idNaUrl }
  async abrirApontamentoVinculado(t, { linha = 0, coluna = 'codigo' } = {}) {
    const { p, tela } = t;
    const card = p.locator('app-ordem-producao-form p-accordion').filter({ hasText: 'Quantidade parcial' }).last();
    const tr = card.locator('.p-datatable-scrollable-body tbody tr').filter({ has: p.locator('a.link-tabela') });
    const a = tr.nth(linha).locator('td').nth(coluna === 'item' ? 1 : 0).locator('a.link-tabela').first();
    if (!(await a.count())) throw new Error(`a linha ${linha} do card Apontamentos vinculados não tem link na coluna ${coluna}`);
    const nova = p.context().waitForEvent('page', { timeout: 6000 }).catch(() => null);
    const antes = p.url();
    await a.click();
    const p2 = await nova; const alvo = p2 || p;
    if (p2) { await p2.waitForLoadState('domcontentloaded').catch(() => {}); await tela.pronto(p2, 1500).catch(() => {}); } else await tela.pronto(p, 1500);
    await alvo.locator('header-form, app-grid').first().waitFor({ timeout: 20000 }).catch(() => {});
    const u = new URL(alvo.url());
    const cabecalho = tela.limpo(await alvo.locator('header-form, app-grid').first().innerText().catch(() => '')).slice(0, 120);
    const temFormulario = (await alvo.locator('form#form, app-ordem-producao-form, app-apontamento-producao-form').count()) > 0; const temListagem = (await alvo.locator('app-grid').count()) > 0;
    const out = { novaAba: !!p2, url: u.pathname + u.search, cabecalho, temFormulario, temListagem, idNaUrl: Number((u.search.match(/id=(\d+)/) || [])[1]) || null };
    if (p2) { await p2.close().catch(() => {}); await p.bringToFront(); } else if (p.url() !== antes) await p.goBack().catch(() => {});
    return out;
  },
};
