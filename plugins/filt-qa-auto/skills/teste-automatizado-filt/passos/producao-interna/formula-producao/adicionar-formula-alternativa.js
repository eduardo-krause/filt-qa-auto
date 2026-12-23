// Tela: Cadastros › Produção Interna › Fórmula de Produção (/producao-interna/formula-producao/form?id=<ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO>)
module.exports = {
  // Abre a fórmula do item, clica Adicionar, preenche a composição (alternativa, vigência Ativa) e salva.
  // args: { itemFilial (ID_ITEM_FILIAL do item produzido), descricao, vigencia = 'Ativa', materiasPrimas: [{ item, quantidade }]  (quantidade digitada como na tela: 1 = 1,000; 0,5 = 0,500) }
  // → { id (ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO_COMPOSICAO lido do BANCO), toasts }
  async adicionarFormulaAlternativa(t, { itemFilial, descricao, vigencia = 'Ativa', materiasPrimas }) {
    const { p, tela } = t;
    const idF = await t.banco.valor('select ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO from PRODUCAO_INTERNA_FORMULA_PRODUCAO where ID_ITEM_FILIAL = ?', [itemFilial]);
    if (!idF) throw new Error('o item ' + itemFilial + ' não tem cadastro de fórmula de produção');
    await tela.abrir(p, '/producao-interna/formula-producao/form?id=' + idF); await tela.pronto(p, 1200);
    await tela.botao(p, 'Adicionar', { noDialogo: false });
    const d = p.locator('.p-dialog:visible').last(); await d.waitFor({ timeout: 15000 });
    await d.locator('input#descricao').fill(descricao);
    await tela.dropdown(p, d, 'Vigência', vigencia);
    for (const mp of materiasPrimas) {
      await tela.autocomplete(p, d.locator('input#materiaPrima'), mp.item, mp.item);
      // a máscara da quantidade lê o número como se digita ("1" = 1,000) e o Tab depois dela já inclui a matéria-prima na lista (o botão Incluir fica desabilitado)
      await tela.digitar(p, d.locator('p-inputnumber#quantidadeUtilizada input').first(), String(mp.quantidade).replace('.', ','));
      const inc = d.getByRole('button', { name: 'Incluir', exact: true }).first();
      if (await inc.isEnabled()) await tela.botao(p, 'Incluir', { escopo: d });
    }
    await tela.botao(p, 'Confirmar', { escopo: d });
    await tela.pronto(p, 800);
    await tela.fecharToasts(p).catch(() => {});
    await p.locator('button[title=Salvar]').first().click();
    const vistos = new Set(); const t0 = Date.now();
    while (Date.now() - t0 < 60000) { (await tela.toasts(p)).forEach((x) => vistos.add(x)); if (vistos.size) break; await tela.esperar(p, 300); }
    await tela.pronto(p, 800);
    const id = await t.banco.valor('select ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO_COMPOSICAO from PRODUCAO_INTERNA_FORMULA_PRODUCAO_COMPOSICAO where DESCRICAO = ? and ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO = ?', [descricao, idF]);
    return { id: id == null ? null : Number(id), toasts: [...vistos] };
  },
};
