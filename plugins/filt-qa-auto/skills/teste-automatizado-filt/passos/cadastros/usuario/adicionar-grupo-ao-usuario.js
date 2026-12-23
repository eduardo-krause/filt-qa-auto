// Tela: Cadastros › Usuário (/master/usuario/form?id=<ID_USUARIO>), seção "Grupos" (app-grupoUsuarioFilial)
// Botão "Adicionar Grupos" (cabeçalho da seção) → diálogo "Grupo x Filial": Grupo (p-autocomplete #grupo, item "<id> <descrição>")
// + Filial (p-autocomplete múltiplo #filial) → Adicionar (só muda a lista na tela; o diálogo pode ficar aberto e limpo: Cancelar)
// → Salvar do usuário (grava). Banco: GRUPO_USUARIO_FILIAL (ID_GRUPO_USUARIO, ID_USUARIO, ID_FILIAL).
// Uma tentativa por controle: se não responder, para com o que a tela mostrou (contorno é bug).
const { limpo } = require('../../_comum');

module.exports = {
  // Vincula o usuário a um grupo que ele ainda NÃO tem, nas filiais pedidas, e salva o usuário.
  // args: { idUsuario, grupo: 'DESCRIÇÃO DO GRUPO', filiais: [ID_FILIAL...] | 'todas' }
  // → { linhas: [grupos na seção depois], chips, toasts, dialogos, status, banco: [ID_FILIAL...] }
  async adicionarGrupoAoUsuario(t, { idUsuario, grupo, filiais }) {
    const { p, tela } = t;
    const g = await t.banco.linha('select ID_GRUPO_USUARIO id from GRUPO_USUARIO where DESCRICAO = ?', [grupo]);
    if (!g) throw new Error(`grupo "${grupo}" não existe no banco`);
    const ja = await t.banco.linha('select count(*) n from GRUPO_USUARIO_FILIAL where ID_USUARIO = ? and ID_GRUPO_USUARIO = ?', [idUsuario, g.id]);
    if (Number(ja.n)) throw new Error(`usuário ${idUsuario} já está no grupo "${grupo}" (use definirFiliaisDoGrupo)`);
    const todas = await t.banco.consultar('select ID_FILIAL id, FANTASIA f from FILIAL');
    const querIds = filiais === 'todas' ? todas.map((x) => x.id) : filiais.map(Number);
    const quer = todas.filter((x) => querIds.includes(Number(x.id))).map((x) => x.f);
    if (quer.length !== querIds.length) throw new Error('filial inexistente em ' + JSON.stringify(filiais));

    await tela.abrir(p, '/master/usuario/form?id=' + idUsuario);
    const btn = p.locator('app-grupousuariofilial button[title="Adicionar Grupos"], app-grupoUsuarioFilial button[title="Adicionar Grupos"]').first();
    await btn.waitFor({ timeout: 20000 }).catch(() => { throw new Error('botão "Adicionar Grupos" não aparece na seção Grupos'); });
    await btn.click();
    await tela.pronto(p, 600);
    const d = p.locator('.p-dialog:visible').filter({ has: p.locator('.p-dialog-header', { hasText: 'Grupo x Filial' }) }).last();
    await d.waitFor({ timeout: 10000 }).catch(() => { throw new Error('diálogo "Grupo x Filial" não abriu'); });
    const ops = p.locator('.p-autocomplete-panel:visible li');

    // Grupo
    const ig = d.locator('input#grupo');
    const buscas = [];
    const ouvir = async (r) => { if (/grupo-usuario/.test(r.url())) { let n = ''; try { const j = await r.json(); n = Array.isArray(j) ? j.length + ' itens' : typeof j; } catch (e) {} buscas.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${n}`); } };
    p.on('response', ouvir);
    await ig.click(); await p.keyboard.type(grupo.slice(0, 18), { delay: 40 }); await tela.pronto(p, 700);
    await ops.first().waitFor({ timeout: 8000 }).catch(() => {});
    p.off('response', ouvir);
    const tg = (await ops.allInnerTexts()).map(limpo);
    const ig2 = tg.findIndex((x) => x === grupo || x.replace(/^\d+\s*/, '') === grupo);
    if (ig2 < 0) throw new Error(`grupo "${grupo}" não aparece no autocomplete (opções: ${tg.slice(0, 10).join(' | ') || 'nenhuma'}; campo: "${await ig.inputValue()}"; buscas: ${buscas.join(' ; ') || 'nenhuma'})`);
    await ops.nth(ig2).click(); await tela.pronto(p, 400);
    const escolhido = limpo(await ig.inputValue());
    if (escolhido !== grupo) throw new Error(`campo Grupo ficou "${escolhido}" depois de escolher "${grupo}"`);

    // Filiais
    const nomes = async () => (await d.locator('.p-autocomplete-token .p-autocomplete-token-label').allInnerTexts()).map(limpo);
    if (filiais === 'todas') { await d.getByRole('button', { name: 'Adicionar todas as filiais' }).click(); await tela.pronto(p, 600); }
    for (const f of quer) {
      if ((await nomes()).includes(f)) continue;
      const inp = d.locator('input#filial');
      await inp.click(); await p.keyboard.type(f.slice(0, 12), { delay: 40 }); await tela.pronto(p, 600);
      await ops.first().waitFor({ timeout: 8000 }).catch(() => {});
      const tx = (await ops.allInnerTexts()).map(limpo);
      const i = tx.findIndex((x) => x === f || x.replace(/^\d+\s*/, '') === f);
      if (i < 0) throw new Error(`filial "${f}" não aparece no autocomplete (opções: ${tx.join(' | ') || 'nenhuma'})`);
      await ops.nth(i).click(); await tela.pronto(p, 400);
    }
    const chips = await nomes();
    const faltam = quer.filter((x) => !chips.includes(x));
    if (faltam.length) throw new Error(`filiais não ficaram no diálogo: ${faltam.join(', ')} (chips: ${chips.join(', ')})`);
    await d.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await tela.pronto(p, 600);
    if (await d.isVisible().catch(() => false)) { await d.getByRole('button', { name: 'Cancelar', exact: true }).click(); await tela.pronto(p, 400); }
    const abertos = await tela.textoDialogos(p);
    if (abertos.length) throw new Error('depois do Adicionar ainda há diálogo aberto: ' + abertos.join(' || ') + ' · toasts: ' + (await tela.toasts(p)).join(' | '));
    const linhas = (await p.locator('app-grupousuariofilial tr.table-body-line td:nth-child(2), app-grupoUsuarioFilial tr.table-body-line td:nth-child(2)').allInnerTexts()).map(limpo);
    if (!linhas.includes(grupo)) throw new Error(`grupo "${grupo}" não apareceu na seção Grupos depois do Adicionar (linhas: ${linhas.join(' | ')})`);
    await tela.fecharToasts(p);
    const s = await tela.salvar(p);
    const banco = (await t.banco.consultar('select ID_FILIAL from GRUPO_USUARIO_FILIAL where ID_USUARIO = ? and ID_GRUPO_USUARIO = ? order by ID_FILIAL', [idUsuario, g.id])).map((x) => Number(x.ID_FILIAL));
    return { linhas, chips, toasts: s.toasts, dialogos: s.dialogos, status: s.status, banco };
  },
};
