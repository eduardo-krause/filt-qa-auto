// Tela: Processos › Produção Interna › Ordem de Produção — ⋮ › Cancelar
const ap = require('./_apoio');

module.exports = {
  // Abre form?id, aciona ⋮ › Cancelar e responde o diálogo (confirmar: true = primeiro botão de confirmação; false = Cancelar/Não).
  // → { menu, cancelarNoMenu, dialogos (texto antes de responder), toasts, status (STATUS lido do banco) }
  async cancelar(t, { id, confirmar = true }) {
    const { p, tela } = t;
    await ap.abrirForm(t, id);
    const r = await ap.menu(t, 'Cancelar');
    if (!r.achou) return { menu: r.textos, cancelarNoMenu: false, dialogos: [], toasts: await tela.toasts(p), status: await t.banco.valor('select STATUS from PRODUCAO_INTERNA_ORDEM_PRODUCAO where ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO = ?', [id]) };
    const dialogos = await tela.textoDialogos(p);
    if (confirmar) await tela.confirmar(p, ['Confirmar', 'Sim', 'Cancelar ordem']); else await tela.confirmar(p, ['Não', 'Cancelar']);
    await tela.pronto(p, 1500);
    return { menu: r.textos, cancelarNoMenu: true, dialogos, toasts: await tela.toasts(p), status: await t.banco.valor('select STATUS from PRODUCAO_INTERNA_ORDEM_PRODUCAO where ID_PRODUCAO_INTERNA_ORDEM_PRODUCAO = ?', [id]) };
  },
};
