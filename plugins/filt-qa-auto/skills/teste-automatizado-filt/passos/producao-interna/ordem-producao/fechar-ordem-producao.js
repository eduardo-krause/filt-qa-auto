// Tela: Processos › Produção Interna › Ordem de Produção — ⋮ › Fechar ordem
const ap = require('./_apoio');

module.exports = {
  // Abre form?id, aciona ⋮ › Fechar ordem e confirma o diálogo, se houver. → { menu, fecharNoMenu, dialogos, toasts, status (banco) }
  async fechar(t, { id }) {
    const { p, tela } = t;
    await ap.abrirForm(t, id);
    const r = await ap.menu(t, 'Fechar ordem');
    const status = async () => t.banco.valor('select STATUS from PRODUCAO_INTERNA_ORDEM_PRODUCAO where ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO = ?', [id]);
    if (!r.achou) return { menu: r.textos, fecharNoMenu: false, dialogos: [], toasts: await tela.toasts(p), status: await status() };
    const dialogos = await tela.textoDialogos(p);
    if (await tela.dialogo(p)) await tela.confirmar(p, ['Confirmar', 'Sim', 'Fechar']);
    await tela.pronto(p, 1500);
    return { menu: r.textos, fecharNoMenu: true, dialogos, toasts: await tela.toasts(p), status: await status() };
  },
};
