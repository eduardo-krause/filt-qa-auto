// Tela: Processos › Produção Interna › Ordem de Produção — Local de estoque de uma matéria-prima do subcard Matérias-primas
const ap = require('./_apoio');

module.exports = {
  // Na ordem já gerada (ou em edição): escolhe o local da linha da matéria-prima. A lista só traz locais com saldo do item.
  // args: { item (descrição da matéria-prima), local (nome do local) } → { linhas (lerLinhas depois), opcoes (locais oferecidos) }
  async definirLocalDaMateriaPrima(t, { item, local }) {
    const { p, tela } = t;
    const tr = p.locator(ap.FORM + ' table:not(.tabela-itens) tbody.p-datatable-tbody tr').filter({ hasText: item }).first();
    if (!(await tr.count())) throw new Error(`a matéria-prima "${item}" não está no subcard Matérias-primas`);
    const inp = tr.locator('td').nth(2).locator('input').first();
    if (!(await inp.isEnabled())) throw new Error(`o Local de estoque da matéria-prima "${item}" está desabilitado`);
    await tr.locator('td').nth(2).locator('button.p-autocomplete-dropdown').first().click().catch(() => {});
    await tela.pronto(p, 700);
    const opcoes = (await p.locator('.p-autocomplete-panel:visible li').allInnerTexts()).map(tela.limpo);
    await p.keyboard.press('Escape'); await tela.esperar(p, 300);
    await tela.autocomplete(p, inp, local, local);
    await tela.pronto(p, 800);
    return { linhas: await ap.lerLinhas(t), opcoes };
  },
};
