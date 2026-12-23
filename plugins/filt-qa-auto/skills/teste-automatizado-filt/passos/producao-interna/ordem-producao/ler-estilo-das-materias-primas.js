// Tela: Processos › Produção Interna › Ordem de Produção — cor e sublinhado das colunas Quantidade à baixar e Saldo
const ap = require('./_apoio');

module.exports = {
  // Estilo computado do texto das células "Quantidade à baixar" e "Saldo" de cada matéria-prima.
  // → [{ descricao, baixar: { cor: 'rgb(r, g, b)', sublinhado: bool, decoracao }, saldo: { ... } }]
  async lerEstiloMateriasPrimas(t) {
    const { p } = t;
    return p.locator(ap.FORM).evaluate((f) => {
      const est = (td) => {
        const alvo = td.querySelector('span') || td; const cs = getComputedStyle(alvo);
        const dec = cs.textDecorationLine || cs.textDecoration || '';
        return { cor: cs.color, sublinhado: /underline/.test(dec), decoracao: dec, classes: alvo.className || '' };
      };
      const out = [];
      f.querySelectorAll('table:not(.tabela-itens) tbody.p-datatable-tbody tr').forEach((tr) => {
        const tds = tr.querySelectorAll('td'); if (tds.length < 8) return;
        const nome = (tds[0].innerText || '').replace(/\s+/g, ' ').trim().replace(/^\d+\s*-\s*/, '');
        out.push({ descricao: nome, baixar: est(tds[4]), saldo: est(tds[7]) });
      });
      return out;
    });
  },
};
