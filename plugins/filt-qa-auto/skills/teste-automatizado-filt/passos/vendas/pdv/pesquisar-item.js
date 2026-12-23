// Tela: PDV › Venda — campo "Pesquisar item..." → cartões `.card-item` (nome, preço, `.item-stock`: "04 - STG (36)"; classe saldo-zerado = vermelho)
const { pagina, limpo, num } = require('./_apoio');
module.exports = {
  // args: { pagina?, termo } → { itens: [{ descricao, local, saldo, zerado, cor, texto }] }
  async pesquisar(t, { pagina: pg, termo }) {
    const p = pagina(t, { pagina: pg });
    const c = p.getByPlaceholder('Pesquisar item...').first();
    await c.click(); await c.fill(''); await c.fill(termo);
    await p.waitForTimeout(3000);
    const itens = await p.locator('.card-item').evaluateAll((els) => els.map((e) => {
      const s = e.querySelector('.item-stock');
      return { texto: e.innerText.replace(/\s+/g, ' ').trim(), stock: s ? s.innerText.replace(/\s+/g, ' ').trim() : '', zerado: !!(s && s.classList.contains('saldo-zerado')), cor: s ? getComputedStyle(s).color : '' };
    }));
    return { itens: itens.map((i) => {
      const m = /^(.*?)\s*R\$/.exec(i.texto);
      const sm = /(.+?)\s*\((-?[\d.,]+)\)/.exec(i.stock);
      return { descricao: limpo(m ? m[1] : i.texto), local: sm ? limpo(sm[1]) : i.stock, saldo: sm ? num(sm[2]) : null, zerado: i.zerado, cor: i.cor, texto: i.texto };
    }) };
  },
};
