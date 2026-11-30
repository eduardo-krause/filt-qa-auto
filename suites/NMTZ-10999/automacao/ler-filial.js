module.exports = async (p) => { await p.waitForTimeout(5000); return (await p.locator('.toolbar-btn-empresa').first().innerText().catch(() => 'sem botão')).replace(/\s+/g, ' '); };
