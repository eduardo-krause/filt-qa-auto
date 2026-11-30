module.exports = async (p) => {
  const chips = await p.$$eval('.p-chips-token-label, .p-multiselect-token, [class*=token]', a => a.map(x => x.innerText.trim()).filter(Boolean));
  await p.locator('#filial').click().catch(()=>{}); await p.waitForTimeout(800);
  const itens = await p.$$eval('li[role=option], .p-autocomplete-item, .p-multiselect-item, li.p-dropdown-item', a => a.map(x => x.innerText.trim()));
  return { chips, itens };
};
