// Tela: Processos › Produção Interna › Ordem de Produção — toasts e diálogos visíveis agora
module.exports = {
  // → { toasts: [...], dialogos: [...] }
  async lerAvisos(t) { return { toasts: await t.tela.toasts(t.p), dialogos: await t.tela.textoDialogos(t.p) }; },
};
