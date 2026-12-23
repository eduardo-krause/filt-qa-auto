// Tela: Processos › Produção Interna › Apontamento de Produção — lixeira da listagem + confirmação
const ap = require('./_apoio');

module.exports = {
  // Abre a listagem, clica a lixeira da linha com esse Código e responde o diálogo (confirmar: true = Excluir; false = Cancelar).
  // → { dialogos (texto antes de responder), toasts, existe (o apontamento continua no banco) }
  async excluir(t, { id, confirmar = true }) {
    const { p, tela } = t;
    await tela.abrir(p, ap.ROTA); await tela.pronto(p, 1000);
    const lin = p.locator('app-grid tbody tr').filter({ has: p.locator(`div.ellipsis[title="${id}"]`) }).first();
    await lin.waitFor({ timeout: 20000 }).catch(() => {});
    if (!(await lin.count())) throw new Error(`o apontamento ${id} não aparece na primeira página da listagem`);
    await lin.locator('i.ph-trash').click(); await tela.pronto(p, 700);
    const dialogos = await tela.textoDialogos(p);
    await tela.fecharToasts(p).catch(() => {});
    if (confirmar) await tela.confirmar(p, ['Excluir', 'Confirmar', 'Sim']); else await tela.confirmar(p, ['Cancelar', 'Não']);
    const toasts = await ap.juntarAvisos(t, 2000); await tela.pronto(p, 1000);
    const existe = Number(await t.banco.valor('select count(*) from PRODUCAO_INTERNA_APONTAMENTO_PRODUCAO where ID_PRODUCAO_INTERNA_PONTAMENTO_PRODUCAO = ?', [id])) > 0;
    return { dialogos, toasts, existe };
  },
};
