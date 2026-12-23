// Tela: Processos › Produção Interna › Ordem de Produção (listagem) — link Legendas e barra de status das linhas (só lê)
const { lerLegendaDaListagem } = require('../../_legenda');

module.exports = {
  // args: { codigos?: [ids das ordens cuja barra de status interessa; vazio = todas as linhas da 1ª página] }
  // → { legenda: [{ status, cor }], linhas: [{ codigo, classe, cor }] }   (cor = rgb(r, g, b) computado)
  async lerCoresDaLegenda(t, { codigos = [] } = {}) { return lerLegendaDaListagem(t, { rota: '/producao-interna/ordem-producao', codigos }); },
};
