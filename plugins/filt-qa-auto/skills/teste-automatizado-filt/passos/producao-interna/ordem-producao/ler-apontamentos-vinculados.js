// Tela: Processos › Produção Interna › Ordem de Produção — card Apontamentos vinculados (só lê)
const ap = require('./_apoio');

module.exports = {
  // abrir: { id } abre form?id (obrigatório se a tela da ordem não está aberta).
  // → { cards: [títulos na ordem], cabecalhos: [...], linhas: [{ codigo, item, total, parcial, saldo, data, hrefCodigo, hrefItem }], mensagemVazio (texto do card quando não há linhas) }
  async lerApontamentosVinculados(t, { id } = {}) {
    const { p, tela } = t;
    if (id) await ap.abrirForm(t, id);
    await tela.pronto(p, 800);
    return p.locator(ap.FORM).evaluate((f) => {
      const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
      const n = (s) => { const m = String(s == null ? '' : s).match(/-?[\d.]*\d(,\d+)?/); if (!m) return null; const x = m[0].replace(/\./g, '').replace(',', '.'); return isNaN(Number(x)) ? null : Number(x); };
      const todos = [...f.querySelectorAll('p-accordion')].filter((a) => !a.parentElement.closest('p-accordion'));
      const cards = todos.map((a) => { const h = a.querySelector('.header-title'); return clean(h ? h.innerText : ''); });
      const alvo = todos.find((a) => /Apontamentos vinculados/.test(a.innerText));
      if (!alvo) return { cards, cabecalhos: [], linhas: [], mensagemVazio: null, existe: false };
      const cabecalhos = [...alvo.querySelectorAll('th')].map((th) => clean(th.innerText));
      const linhas = [...alvo.querySelectorAll('.p-datatable-scrollable-body tbody tr, tbody.p-datatable-tbody tr')].filter((tr) => tr.querySelectorAll('td').length >= 6).map((tr) => {
        const td = [...tr.querySelectorAll('td')]; const a = (i) => td[i].querySelector('a');
        return { codigo: Number(clean(td[0].innerText)) || clean(td[0].innerText), item: clean(td[1].innerText), total: n(td[2].innerText), parcial: n(td[3].innerText), saldo: n(td[4].innerText), data: clean(td[5].innerText), hrefCodigo: a(0) ? a(0).getAttribute('href') : null, hrefItem: a(1) ? a(1).getAttribute('href') : null };
      });
      const txt = clean(alvo.innerText).replace(/^Apontamentos vinculados\s*/, '');
      return { cards, cabecalhos, linhas, mensagemVazio: linhas.length ? null : txt, existe: true };
    });
  },
};
