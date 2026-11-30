module.exports = async (p) => {
  await p.mouse.click(1518, 126); await p.waitForTimeout(800);
  await p.locator('a.dropdown-item', { hasText: 'Ver chave' }).first().click({ timeout: 8000 });
  await p.waitForTimeout(2500);
  const dlg = await p.$$eval('.p-dialog, [role=dialog], .modal', a => a.map(x => x.innerText.replace(/nmtz_pk_\S+/g,'nmtz_pk_<oculto>').replace(/\n+/g,' | ').slice(0,900)));
  const btns = await p.$$eval('.p-dialog button, [role=dialog] button, .modal button', a => a.map(x => x.innerText.trim()).filter(Boolean));
  return { dlg, btns };
};
