module.exports = async (p, args, lib, ctx) => {
  const base = new URL(p.url()).origin;
  const resp = [];
  p.on('response', (r) => { if (/logo|s3\.amazonaws|\.jpg|\.png/i.test(r.url())) resp.push(r.status() + ' ' + r.url().slice(0, 140)); });
  await p.goto(base + '/fiscal/configuracao-dfe', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(9000);
  const imgs = await p.evaluate(() => [...document.querySelectorAll('img')].map((i) => `${i.getAttribute('src') || ''}`.slice(0, 140) + ` ${i.naturalWidth}x${i.naturalHeight}`));
  const texto = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300));
  return { imgs, respostas: resp, texto };
};
