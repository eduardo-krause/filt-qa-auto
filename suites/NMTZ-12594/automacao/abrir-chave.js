module.exports = async (p) => {
  const reqs = [];
  p.on('response', r => { if (/api-publica|api-key/i.test(r.url())) reqs.push(r.request().method() + ' ' + r.url() + ' ' + r.status()); });
  await p.locator('tr', { hasText: 'NMTZ-12594' }).first().click();
  await p.waitForTimeout(2500);
  const inputs = await p.$$eval('input,textarea', a => a.map(x => ({ id: x.id, name: x.name, v: (x.value || '').replace(/(nmtz_pk_.{6}).*/, '$1…') })));
  const btns = await p.$$eval('button', a => a.map(x => x.innerText.trim()).filter(Boolean));
  return { url: p.url(), reqs, inputs, btns };
};
