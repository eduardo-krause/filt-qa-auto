// Tela: Cadastros › Usuário (/master/usuario/form?id=<ID_USUARIO>) — campo "Tipo de Usuário" (p-dropdown #tipo: Normal = 'N', Administrador = 'S')
// → Salvar do usuário. Banco: USUARIO.TIPO_USUARIO. Uma tentativa (contorno é bug).
const { limpo } = require('../../_comum');

module.exports = {
  // args: { idUsuario, tipo: 'Normal' | 'Administrador' } → { antes, depois (tela), status, toasts, dialogos, banco (TIPO_USUARIO) }
  async alterarTipoDoUsuario(t, { idUsuario, tipo }) {
    const { p, tela } = t;
    await tela.abrir(p, '/master/usuario/form?id=' + idUsuario);
    const host = p.locator('p-dropdown#tipo').first();
    await host.waitFor({ timeout: 20000 }).catch(() => { throw new Error('campo Tipo de Usuário (#tipo) não apareceu'); });
    const antes = limpo(await host.locator('.p-dropdown-label').innerText());
    // a tela habilita o campo só depois de carregar o usuário: espera até 10 s antes de dizer que está desabilitado
    for (let k = 0; k < 10 && /p-disabled/.test((await host.locator('.p-dropdown').first().getAttribute('class')) || ''); k++) await tela.esperar(p, 1000);
    if (/p-disabled/.test((await host.locator('.p-dropdown').first().getAttribute('class')) || '')) throw new Error(`Tipo de Usuário desabilitado (mostra "${antes}")`);
    if (antes.toLowerCase() !== tipo.toLowerCase()) {
      await host.locator('.p-dropdown').first().click(); await tela.esperar(p, 500);
      const ops = p.locator('li.p-dropdown-item:visible, li[role=option]:visible');
      const tx = (await ops.allInnerTexts()).map(limpo);
      const i = tx.findIndex((x) => x.toLowerCase() === tipo.toLowerCase());
      if (i < 0) throw new Error(`opção "${tipo}" não existe em Tipo de Usuário (opções: ${tx.join(' | ')})`);
      await ops.nth(i).click(); await tela.pronto(p, 400);
    }
    const depois = limpo(await host.locator('.p-dropdown-label').innerText());
    if (depois.toLowerCase() !== tipo.toLowerCase()) throw new Error(`Tipo de Usuário: escolhi "${tipo}" e ficou "${depois}"`);
    const s = await tela.salvar(p);
    const b = await t.banco.linha('select TIPO_USUARIO from USUARIO where ID_USUARIO = ?', [idUsuario]);
    return { antes, depois, status: s.status, toasts: s.toasts, dialogos: s.dialogos, banco: b && b.TIPO_USUARIO };
  },
};
