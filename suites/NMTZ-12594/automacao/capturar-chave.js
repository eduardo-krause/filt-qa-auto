const fs = require('fs'), os = require('os'), path = require('path');
module.exports = async (p) => {
  await p.locator('.btn-toggle-chave').click(); await p.waitForTimeout(500);
  const vals = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll('.chave-plain-valor').forEach(x => {
      const v = x.value || (x.children.length ? '' : x.textContent) || '';
      if (/nmtz_pk_/.test(v)) out.push(v.trim());
    });
    return out;
  });
  const k = vals.find(v => /^nmtz_pk_\S+$/.test(v));
  if (!k) return { ok: false, achados: vals.length };
  const f = path.join(os.homedir(), '.claude/historico-validacoes/NMTZ-12594/automacao/.chave');
  fs.writeFileSync(f, k, { mode: 0o600 });
  return { ok: true, tamanho: k.length, prefixo: k.slice(0, 12) };
};
