module.exports = async (p) => {
  return await p.evaluate(() => { const i = document.querySelector('input[name*="stornado"]'); if (!i) return 'sem input'; return { outer: i.outerHTML.slice(0,300), pai: i.closest('p-checkbox, .p-checkbox, div')?.outerHTML.replace(/\s+/g,' ').slice(0,500) }; });
};
