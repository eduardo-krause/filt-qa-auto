// Ajudante (não é cenário): lê a legenda de status de uma listagem (link "Legendas") e a barra de status das linhas.
// → { legenda: [{ status, cor (rgb computado do quadradinho) }], linhas: [{ codigo, classe (classe do td da barra), cor }] }
module.exports = {
  async lerLegendaDaListagem(t, { rota, codigos = [], esperarMs = 1500 }) {
    const { p, tela } = t;
    await tela.abrir(p, rota); await tela.pronto(p, esperarMs);
    const leg = p.getByText('Legendas', { exact: false }).first();
    if (!(await leg.count())) throw new Error('o link Legendas não existe na listagem ' + rota);
    await leg.click(); await tela.pronto(p, 900);
    const legenda = await p.evaluate(() => {
      const d = [...document.querySelectorAll('.p-dialog')].find((x) => x.getBoundingClientRect().width > 0 && /Legendas/.test(x.innerText));
      if (!d) return [];
      return [...d.querySelectorAll('.color')].map((c) => ({ status: (c.parentElement.innerText || '').trim(), cor: getComputedStyle(c).backgroundColor }));
    });
    await p.keyboard.press('Escape'); await tela.pronto(p, 500);
    const linhas = await p.evaluate((cods) => {
      const out = [];
      document.querySelectorAll('table tbody tr').forEach((tr) => {
        const tds = [...tr.querySelectorAll('td')];
        const bar = tds.find((td) => /table-legend/.test(td.className)); if (!bar) return;
        const codigo = (tds.find((td) => /column-row/.test(td.className)) || {}).innerText || '';
        if (cods.length && !cods.includes(String(codigo).trim())) return;
        out.push({ codigo: String(codigo).trim(), classe: bar.className.replace(/\s+/g, ' ').trim(), cor: getComputedStyle(bar).backgroundColor });
      });
      return out;
    }, codigos.map(String));
    return { legenda, linhas };
  },
};
