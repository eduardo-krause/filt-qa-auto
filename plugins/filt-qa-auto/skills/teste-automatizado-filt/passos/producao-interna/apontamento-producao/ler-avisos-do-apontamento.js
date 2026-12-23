// Tela: Processos › Produção Interna › Apontamento de Produção — toasts e diálogos visíveis agora
module.exports = {
  // espera: ms juntando avisos (padrão 1500). → { toasts: [...], dialogos: [...] }
  async lerAvisos(t, { espera = 1500 } = {}) {
    const ap = require('./_apoio');
    const toasts = await ap.juntarAvisos(t, espera);
    return { toasts, dialogos: await t.tela.textoDialogos(t.p) };
  },
};
