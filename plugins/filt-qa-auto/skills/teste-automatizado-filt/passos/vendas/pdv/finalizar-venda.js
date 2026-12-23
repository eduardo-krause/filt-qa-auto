// Tela: PDV › Venda — Pagamento (Shift+Enter) › forma › Adicionar pagamento › Incluir pagamento › Finalizar venda → POST /api/fiscal/pdv/save (NFC-e)
const { pagina, limpo, aviso, fecharAviso, esperarCarregar, corpo } = require('./_apoio');
module.exports = {
  // args: { pagina?, forma='Dinheiro', semFinalizar=false, soFinalizar=false (já está no pagamento com a forma incluída) } → { ok, status, aviso, corpo, restante }
  async finalizar(t, { pagina: pg, forma = 'Dinheiro', semFinalizar = false, soFinalizar = false }) {
    const p = pagina(t, { pagina: pg });
    t.tela.exigirDfe && (await t.tela.exigirDfe());
    let restante;
    if (!soFinalizar) {
      await p.keyboard.press('Shift+Enter'); await p.waitForTimeout(2500); await esperarCarregar(p);
      if (!(await p.locator('.botoes-pagamentos').count())) throw new Error('a tela de pagamento não abriu (avisos: ' + (await aviso(p)) + ')');
      await p.locator('.botoes-pagamentos').getByText(forma).first().click(); await p.waitForTimeout(800);
      await p.getByText('Adicionar pagamento').first().click(); await p.waitForTimeout(1500);
      await p.getByText('Incluir pagamento').first().click(); await p.waitForTimeout(1500);
      const c0 = await corpo(p); restante = (/Restante\s*\|?\s*R\$\s*([\d.,]+)/.exec(c0) || [])[1];
    }
    if (semFinalizar) return { ok: true, restante };
    const resp = p.waitForResponse((r) => /fiscal\/pdv\/save/.test(r.url()) && r.request().method() === 'POST', { timeout: 120000 }).catch(() => null);
    await p.getByText('Finalizar venda').first().click();
    const r = await resp; let corpoResp = '';
    if (r) corpoResp = (await r.text().catch(() => '')).slice(0, 1500);
    await p.waitForTimeout(3000); await esperarCarregar(p);
    const av = await aviso(p);
    if (av) await fecharAviso(p);
    await p.waitForTimeout(2500);
    const depois = { url: p.url(), tela: (await corpo(p)).slice(0, 500) };
    const toast = limpo(await p.locator('.toast, .toast-message, .alert, .p-toast').allInnerTexts().then((a) => a.join(' ')).catch(() => ''));
    return { ok: !!r && r.status() < 400 && !av, status: r && r.status(), aviso: av || toast, corpo: corpoResp, restante, depois };
  },
  // só avança até o pagamento (forma incluída) sem finalizar
  async avancarAtePagamento(t, args) { return module.exports.finalizar(t, { ...args, semFinalizar: true }); },
};
