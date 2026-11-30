module.exports = async (p) => {
  const ins = await p.$$eval('input,p-multiselect,p-dropdown', x => x.filter(i => i.offsetParent).map(i => `${i.tagName}#${i.id}[${i.name}]`));
  await p.locator('p-multiselect').first().click().catch(()=>{});
  return ins;
};
