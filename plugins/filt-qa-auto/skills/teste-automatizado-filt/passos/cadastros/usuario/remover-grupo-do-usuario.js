// Tela: Cadastros › Usuário (/master/usuario/form?id=<ID_USUARIO>), seção "Grupos" (app-grupoUsuarioFilial)
// Lixeira (app-remover) na linha do grupo → confirmação "Cancelar / Excluir" → o componente tira o grupo e já dispara o Salvar do usuário.
// Se depois disso o grupo continuar no banco, clica no Salvar do usuário (registrado em `salvouManual`).
// Banco: GRUPO_USUARIO_FILIAL. Uma tentativa por controle (contorno é bug).
const { limpo } = require('../../_comum');

module.exports = {
  // Tira o usuário do grupo (todas as filiais). args: { idUsuario, grupo: 'DESCRIÇÃO DO GRUPO' }
  // → { confirmacao, toasts, dialogos, salvouManual, banco: [ID_FILIAL...] (deve ficar vazio) }
  async removerGrupoDoUsuario(t, { idUsuario, grupo }) {
    const { p, tela } = t;
    const g = await t.banco.linha('select ID_GRUPO_USUARIO id from GRUPO_USUARIO where DESCRICAO = ?', [grupo]);
    if (!g) throw new Error(`grupo "${grupo}" não existe no banco`);
    await tela.abrir(p, '/master/usuario/form?id=' + idUsuario);
    const linha = p.locator('app-grupousuariofilial tr.table-body-line, app-grupoUsuarioFilial tr.table-body-line').filter({ hasText: grupo }).first();
    await linha.waitFor({ timeout: 20000 }).catch(() => { throw new Error(`grupo "${grupo}" não aparece na seção Grupos do usuário ${idUsuario}`); });
    await linha.locator('app-remover i').first().click();   // o <a> da lixeira tem tamanho 0: clica no ícone
    await tela.pronto(p, 600);
    const c = p.locator('.p-dialog:visible, .p-confirm-dialog:visible, [role=alertdialog]:visible').last();
    await c.waitFor({ timeout: 10000 }).catch(() => { throw new Error('confirmação de exclusão não abriu'); });
    const confirmacao = limpo(await c.innerText()).slice(0, 300);
    await c.getByRole('button', { name: /^\s*excluir\s*$/i }).first().click();
    await tela.pronto(p, 1500);
    const toasts = await tela.toasts(p);
    const dialogos = await tela.textoDialogos(p);
    const ler = async () => (await t.banco.consultar('select ID_FILIAL from GRUPO_USUARIO_FILIAL where ID_USUARIO = ? and ID_GRUPO_USUARIO = ? order by ID_FILIAL', [idUsuario, g.id])).map((x) => Number(x.ID_FILIAL));
    let banco = await ler();
    let salvouManual = false;
    if (banco.length) {
      salvouManual = true;
      await tela.fecharToasts(p);
      const s = await tela.salvar(p);
      toasts.push(...s.toasts); dialogos.push(...s.dialogos);
      banco = await ler();
    }
    return { confirmacao, toasts, dialogos, salvouManual, banco };
  },
};
