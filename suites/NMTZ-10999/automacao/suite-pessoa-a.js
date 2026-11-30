// DESCARTÁVEL: monta a "pessoa A" pela tela (NMTZ-10999). PA_SALVAR=1 para gravar; sem ele, só monta na tela.
const D = { cpf: '21067570934', nome: 'TESTE NMTZ-10999 A', nasc: '10/05/1985', ie: '251234568', tipo: 'CEREALISTA', cep: '89460044', perfil: 'Consumidor Final', email: 'teste.nmtz10999@exemplo.com.br', indicador: process.env.PA_INDICADOR || 'Contribuinte' };
const P = (t) => t.passos.cadastros.pessoa;
const imp = (t, o) => t.anotar(JSON.stringify(o).slice(0, 2500));
module.exports = {
  tarefa: 'NMTZ-10999', titulo: 'Montar pessoa A', at: { url: 'https://erp-homologacao-nmtz-10999.viasoftcloud.com.br', base: 'AT: nmtz-10999' }, dados: D,
  casos: [{
    id: 'PA', titulo: 'montar pessoa A', origem: 'preparo CT05/14', telas: ['Pessoa'], esperado: 'pessoa A gravada',
    async executar(t) {
      imp(t, await P(t).incluirPessoaFisica({ cpf: D.cpf, nome: D.nome, perfil: D.perfil, email: D.email, indicador: D.indicador, salvar: false }));
      imp(t, await P(t).informarDataNascimento({ data: D.nasc }));
      imp(t, await P(t).informarInscricaoETipoDoComplemento({ complemento: 1, inscricaoEstadual: D.ie, tipoPessoa: D.tipo }));
      imp(t, await P(t).adicionarEnderecoAoComplemento({ complemento: 0, tipo: 'Principal', cep: D.cep, telefone: '4733334444' }));
      imp(t, await P(t).adicionarEnderecoAoComplemento({ complemento: 0, tipo: 'Alternativo', cep: D.cep, logradouro: 'RUA ALTERNATIVA', telefone: '47988887777' }));
      imp(t, await P(t).adicionarComplemento({ perfil: D.perfil, email: D.email }));
      imp(t, await P(t).adicionarEnderecoAoComplemento({ complemento: 1, tipo: 'Principal', cep: D.cep, telefone: '4733335555' }));
      imp(t, await P(t).adicionarComplemento({ perfil: D.perfil, email: D.email }));
      imp(t, await P(t).adicionarEnderecoAoComplemento({ complemento: 2, tipo: 'Principal', cep: D.cep, telefone: '4733336666' }));
      t.confere('montado na tela', true, true);
      if (!process.env.PA_SALVAR) return;
      const s = await P(t).salvarPessoa({}); imp(t, s);
      const id = await t.banco.valor('select ID_PESSOA from PESSOA where IDENTIFICACAO = ?', [D.cpf]);
      t.guardar('id', id); t.confere('pessoa gravada', !!id, true);
    },
  }],
};
