module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  const out = [];
  for (const r of args.rotas) {
    await p.goto(base + r, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await p.waitForTimeout(2500);
    const t = await p.evaluate(() => ({ url: location.pathname, h: (document.querySelector('h1,h2,.page-title,.titulo')||{}).textContent, corpo: document.body.innerText.slice(0, 120).replace(/\s+/g,' ') }));
    out.push(r + ' -> ' + JSON.stringify(t));
  }
  return out;
};
