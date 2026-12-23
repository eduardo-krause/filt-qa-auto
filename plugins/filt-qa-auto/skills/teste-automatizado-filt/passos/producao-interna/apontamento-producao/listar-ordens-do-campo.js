// Tela: Processos › Produção Interna › Apontamento de Produção — lista (seta) do campo Ordem de produção
const ap = require('./_apoio');

module.exports = {
  // Abre apontamento novo (novo: false = usa a tela aberta), abre a lista do campo e lê as opções.
  // → { opcoes: [{ id, data (dd/mm/aaaa), item (texto depois da data; '' se a tela não mostra o item), texto }] }  (texto = "<id><data de emissão><item produzido>" colados, como a tela mostra)
  async listarOrdensDoCampo(t, { novo = true } = {}) {
    const { p, tela } = t;
    if (novo) await ap.abrirNovo(t);
    await p.locator('input#ordemProducao').fill('');
    await p.locator('p-autocomplete:has(input#ordemProducao) button.p-autocomplete-dropdown').click(); await tela.pronto(p, 900);
    const textos = (await p.locator('.p-autocomplete-panel:visible li').allInnerTexts()).map(tela.limpo);
    await p.keyboard.press('Escape'); await tela.esperar(p, 300);
    return { opcoes: textos.map((x) => { const m = x.match(/^(\d+?)\s*(\d{2}\/\d{2}\/\d{4})\s*(.*)$/) || []; return { id: Number(m[1]) || null, data: m[2] || null, item: (m[3] || '').trim(), texto: x }; }) };
  },
};
