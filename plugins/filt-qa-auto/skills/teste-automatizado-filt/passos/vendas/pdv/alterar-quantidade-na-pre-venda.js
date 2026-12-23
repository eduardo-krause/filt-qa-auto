// Tela: PDV › Pré-venda — abre uma pré-venda salva (lápis da linha) e muda a quantidade do item (botão + ou digitando)
const { pagina, limpo, esperarCarregar, aviso, fecharAviso } = require('./_apoio');
module.exports = {
  // args: { pagina?, numero (PRE_VENDA.ID_PRE_VENDA), item, acao: 'mais' | 'digitar', valor? } → { quantidade, quantidadeAntes, avisos: [textos que apareceram], total }
  async alterarQuantidadePreVenda(t, { pagina: pg, numero, item, acao = 'mais', valor }) {
    const p = pagina(t, { pagina: pg });
    if (!/pre-venda/.test(p.url())) { await p.locator('.menu-item:has(img[alt="Pré-venda"])').first().click(); await p.waitForTimeout(2500); }
    await p.locator('tr', { hasText: String(numero) }).first().locator('i.ph-pencil-simple').click(); await p.waitForTimeout(2500); await esperarCarregar(p);
    const row = p.locator('tbody tr', { hasText: item }).first();
    if (!(await row.count())) throw new Error(`item "${item}" não aparece na pré-venda ${numero}`);
    const q = row.locator('input').first();
    const antes = Number((await q.inputValue()).replace(',', '.'));
    const lerAvisos = async () => limpo(await p.locator('body').innerText());
    if (acao === 'mais') await row.locator('button.p-inputnumber-button-up').first().click();
    else { await q.click(); await q.fill(String(valor)); await q.press('Tab'); }
    await p.waitForTimeout(700);
    const corpo = await lerAvisos();
    const avisos = (corpo.match(/[^.|]*(estoque|Estoque|saldo|Saldo)[^|]*/g) || []).map(limpo).slice(0, 4);
    await p.waitForTimeout(1500);
    const avisoDialogo = await aviso(p); if (avisoDialogo) await fecharAviso(p);
    const depois = Number((await q.inputValue()).replace(',', '.'));
    return { quantidadeAntes: antes, quantidade: depois, aviso: avisoDialogo, avisos, corpo: corpo.slice(0, 600) };
  },
};
