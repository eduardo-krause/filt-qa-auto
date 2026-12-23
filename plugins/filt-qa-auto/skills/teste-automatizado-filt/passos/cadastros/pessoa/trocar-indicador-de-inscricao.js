// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N)
const c = require('./_complemento');

module.exports = {
  // Abre a pessoa, troca o "Indicador inscrição estadual" do complemento e salva.
  // args: { id, indicador: 'Não Contribuinte', complemento?: 1 }  devolve { indicador, toasts }
  async trocarIndicadorDeInscricao(t, { id, indicador, complemento = 1 }) {
    if (!id || !indicador) throw new Error('informe args.id e args.indicador');
    await c.abrirPessoa(t, id);
    const indicadorFicou = await c.escolherIndicador(t, complemento, indicador);
    const s = await c.salvar(t, { espera: 2500 });
    return { indicador: indicadorFicou, toasts: s.toasts, dialogos: s.dialogos };
  },
};
