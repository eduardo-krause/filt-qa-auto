// Tela: Processos › Produção Interna › Configuração Setor Produção (/producao-interna/configuracao-setor-producao/form)
module.exports = {
  // Cadastra um setor de produção (sem contas contábeis: o sistema exige as quatro ou nenhuma) e salva.
  // args: { descricao, custo = 'Custo Médio', naturezaApontamento, naturezaOrdem }
  // → { id (lido do BANCO), toasts }
  async criarSetor(t, { descricao, custo = 'Custo Médio', naturezaApontamento, naturezaOrdem }) {
    const { p, tela } = t;
    await tela.abrir(p, '/producao-interna/configuracao-setor-producao/form');
    const f = p.locator('form').first();
    await f.locator('input#descricao').fill(descricao);
    await tela.dropdown(p, f, 'Custo da matéria-prima', custo);
    await tela.autocomplete(p, f.locator('input#naturezaOperacaoApontamentoProducao'), naturezaApontamento, naturezaApontamento);
    await tela.autocomplete(p, f.locator('input#naturezaOperacaoOrdemProducao'), naturezaOrdem, naturezaOrdem);
    await tela.fecharToasts(p).catch(() => {});
    await p.locator('button[title=Salvar]').first().click();
    const vistos = new Set(); const t0 = Date.now();
    while (Date.now() - t0 < 60000) { (await tela.toasts(p)).forEach((x) => vistos.add(x)); if (vistos.size) break; await tela.esperar(p, 300); }
    await tela.pronto(p, 800);
    const toasts = [...vistos];
    const id = await t.banco.valor('select ID_PRODUCAO_INTERNA_SETOR_PRODUCAO from PRODUCAO_INTERNA_SETOR_PRODUCAO where DESCRICAO = ?', [descricao]);
    return { id: id == null ? null : Number(id), toasts };
  },
};
