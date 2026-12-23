// Tela: Processos › Produção Interna › Ordem de Produção — ⋮ › Excluir
const ap = require('./_apoio');

module.exports = {
  // Abre form?id, aciona ⋮ › Excluir e responde o diálogo (confirmar: true = Excluir/Confirmar/Sim).
  // → { menu, excluirNoMenu, dialogos (texto antes de responder), toasts, existe (a ordem continua no banco) }
  async excluir(t, { id, confirmar = true }) {
    const { p, tela } = t;
    await ap.abrirForm(t, id);
    const r = await ap.menu(t, 'Excluir');
    const existe = async () => Number(await t.banco.valor('select count(*) from PRODUCAO_INTERNA_ORDEM_PRODUCAO where ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO = ?', [id])) > 0;
    if (!r.achou) return { menu: r.textos, excluirNoMenu: false, dialogos: [], toasts: await tela.toasts(p), existe: await existe() };
    const dialogos = await tela.textoDialogos(p);
    if (confirmar) await tela.confirmar(p, ['Excluir', 'Confirmar', 'Sim']); else await tela.confirmar(p, ['Cancelar', 'Não']);
    await tela.pronto(p, 1500);
    return { menu: r.textos, excluirNoMenu: true, dialogos, toasts: await tela.toasts(p), existe: await existe() };
  },
};
