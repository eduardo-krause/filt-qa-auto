// Tela: Estoque › Processos › Recálculo dos Saldos de Estoque (/fiscal/recalculo-saldo-estoque)
// Etapas: 1 Seleção dos Itens (Itens → Filtrar → marcar linha → PRÓXIMO → Sim) · 2 Consultar Saldos (Data Inicial → RECALCULAR → Sim) · 3 Aplicar Valores (FINALIZAR → Sim)
const { limpo } = require('../../_comum');
module.exports = {
  // args: { item (descrição exata), dataInicial: 'dd/mm/aaaa', aplicar = true } → { etapa2: texto da etapa Consultar Saldos, final: texto depois de aplicar }
  async recalcularSaldoDoItem(t, { item, dataInicial, aplicar = true }) {
    const { p, tela } = t;
    await tela.abrir(p, '/fiscal/recalculo-saldo-estoque');
    await tela.autocompleteRotulo(p, p, 'Itens', item.slice(0, 18), item);
    await p.getByRole('button', { name: 'Filtrar' }).click(); await tela.pronto(p, 2500);
    await p.locator('tbody tr', { hasText: item }).first().locator('.p-checkbox, input[type=checkbox]').first().click();
    await p.getByRole('button', { name: 'PRÓXIMO' }).click(); await tela.pronto(p, 1500);
    const sim = p.getByRole('button', { name: 'Sim' });
    if (await sim.count()) { await sim.first().click(); await tela.pronto(p, 2500); }
    const di = p.locator('input[placeholder*="Data"], p-calendar input, input[id*=data i]').first();
    if (await di.count()) { await tela.digitar(p, di, dataInicial, { atraso: 120 }); await p.keyboard.press('Tab'); }
    await p.getByRole('button', { name: /RECALCULAR/ }).click(); await tela.pronto(p, 1500);
    if (await sim.count()) { await sim.first().click(); }
    await tela.pronto(p, 6000);
    const etapa2 = limpo(await p.locator('body').innerText());
    let final = '';
    if (aplicar) {
      await p.getByRole('button', { name: /FINALIZAR/ }).click(); await tela.pronto(p, 1500);
      if (await sim.count()) await sim.first().click();
      await tela.pronto(p, 8000);
      final = limpo(await p.locator('body').innerText());
    }
    return { etapa2: etapa2.slice(-900), final: final.slice(-700) };
  },
};
