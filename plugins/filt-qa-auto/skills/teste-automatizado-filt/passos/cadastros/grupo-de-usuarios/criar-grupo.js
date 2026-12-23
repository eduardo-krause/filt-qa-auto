// Tela: Cadastros › Usuários › Grupo de Usuários (/master/grupo-usuario/form) — cria o grupo só com a descrição (sem permissões).
// Banco: GRUPO_USUARIO (ID_GRUPO_USUARIO, DESCRICAO).
module.exports = {
  // args: { descricao } → { idGrupo (lido do banco), criou: bool (false se já existia), toasts }
  async criarGrupo(t, { descricao }) {
    const { p, tela } = t;
    const ja = await t.banco.linha('select ID_GRUPO_USUARIO id from GRUPO_USUARIO where DESCRICAO = ?', [descricao]);
    if (ja) return { idGrupo: Number(ja.id), criou: false, toasts: [] };
    await tela.abrir(p, '/master/grupo-usuario/form');
    await tela.digitar(p, tela.campo(p, 'Descrição'), descricao, { tab: true });
    await p.getByRole('button', { name: 'Salvar', exact: true }).first().click();
    await tela.pronto(p, 1500);
    const toasts = await tela.toasts(p);
    const novo = await t.banco.linha('select ID_GRUPO_USUARIO id from GRUPO_USUARIO where DESCRICAO = ?', [descricao]);
    if (!novo) throw new Error('o grupo "' + descricao + '" não foi gravado (toasts: ' + (toasts.join(' | ') || 'nenhum') + ')');
    return { idGrupo: Number(novo.id), criou: true, toasts };
  },
};
