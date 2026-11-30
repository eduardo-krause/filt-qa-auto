module.exports = async (p) => {
  const out = [];
  const cands = await p.$$('button.vs-btn-symbol-stroke, button.btn-menu-header, .dropdown-toggle, [class*=dropdown] > button, [class*=more], i.ph-dots-three-vertical');
  for (let i = 0; i < cands.length; i++) {
    const box = await cands[i].boundingBox(); const cls = await cands[i].getAttribute('class');
    if (!box) { out.push({ i, cls, visivel: false }); continue; }
    await cands[i].click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600);
    const itens = await p.$$eval('.dropdown-item', a => a.filter(x => x.offsetParent).map(x => x.innerText.trim()));
    out.push({ i, cls: cls.slice(0,60), box: [Math.round(box.x), Math.round(box.y)], itens });
    if (itens.length) break;
  }
  return out;
};
