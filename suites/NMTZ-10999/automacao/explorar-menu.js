module.exports = async (p, args, lib, ctx) => {
  const r = await p.evaluate(async () => {
    const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href') + ' | ' + a.textContent.trim().slice(0, 40)).filter(x => /client/i.test(x));
    return { url: location.href, links };
  });
  return r;
};
