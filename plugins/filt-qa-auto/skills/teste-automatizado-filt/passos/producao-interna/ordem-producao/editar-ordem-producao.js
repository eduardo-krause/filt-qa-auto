// Tela: Processos › Produção Interna › Ordem de Produção — ⋮ › Editar
const ap = require('./_apoio');

module.exports = {
  // Abre form?id, aciona ⋮ › Editar e responde a confirmação (confirmar: true = Confirmar; false = Cancelar; null = deixa o diálogo aberto).
  // Se a opção Editar não existir no menu (ordem Fechada/Cancelada), devolve editarNoMenu:false sem clicar.
  // → { menu: [...itens do ⋮], editarNoMenu, dialogos (antes de responder; [] = não abriu confirmação), quantidadeEditavel, toasts }
  async editar(t, { id, confirmar = true }) {
    const { p, tela } = t;
    await ap.abrirForm(t, id);
    const r = await ap.menu(t, 'Editar');
    if (!r.achou) return { menu: r.textos, editarNoMenu: false, dialogos: [], quantidadeEditavel: false, toasts: await tela.toasts(p) };
    const dialogos = await tela.textoDialogos(p);
    const temDialogo = !!(await tela.dialogo(p));   // ordem que não pode ser editada pode não abrir confirmação
    if (temDialogo && confirmar === true) await tela.botao(p, 'Confirmar');
    else if (temDialogo && confirmar === false) await tela.botao(p, 'Cancelar');
    await tela.pronto(p, 800);
    const quantidadeEditavel = await p.locator(ap.FORM + ' input#quantidade').isEditable();
    return { menu: r.textos, editarNoMenu: true, dialogos, quantidadeEditavel, toasts: await tela.toasts(p) };
  },
};
