module.exports = async (p) => {
  const t = await p.evaluate(() => document.body.innerText.replace(/\n+/g,' | ').slice(0,1500));
  const cl = await p.$$eval('button,a,[role=button],i[class*=icon],i[class*=fa],i[class*=pi],span[class*=btn]', a => a.map(x => (x.innerText||x.title||x.getAttribute('aria-label')||x.className).toString().trim().slice(0,60)).filter(Boolean));
  return { url: p.url(), t, cl: [...new Set(cl)].slice(0,60) };
};
