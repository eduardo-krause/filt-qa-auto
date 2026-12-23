// Tela: Cadastros › Produção Interna › Fórmula de Produção (/producao-interna/formula-producao/form)
module.exports = {
  // Cria a fórmula de um item produzido que ainda NÃO tem fórmula: Novo › Item produzido › Adicionar (composição) › Salvar.
  // args: { item (descrição do item produzido), descricao (da composição), vigencia = 'Ativa', padrao = true (marca "Fórmula padrão"),
  //         materiasPrimas: [{ item, quantidade }] (quantidade como se digita: 2 = 2; '0,25' = 0,250 em unidade com 3 casas) }
  // Para uma 2ª composição do mesmo item use adicionarFormulaAlternativa. Respeita a regra da tela (só uma padrão por item).
  // → { idFormula, idComposicao (lidos do BANCO), toasts }
  async criarFormula(t, { item, descricao, vigencia = 'Ativa', padrao = true, materiasPrimas }) {
    const { p, tela } = t;
    await tela.abrir(p, '/producao-interna/formula-producao'); await tela.pronto(p, 1000);
    await tela.botao(p, 'Novo', { noDialogo: false }); await tela.semLoader(p); await tela.pronto(p, 800);
    await tela.autocomplete(p, p.locator('input#itemProduzido:visible').first(), item, item);
    await tela.botao(p, 'Adicionar', { noDialogo: false });
    const d = p.locator('.p-dialog:visible').last(); await d.waitFor({ timeout: 15000 });
    await d.locator('input#descricao').fill(descricao);
    await tela.dropdown(p, d, 'Vigência', vigencia);
    const box = d.locator('p-checkbox#formulaPadrao');
    const marcado = await box.locator('.p-checkbox-box.p-highlight').count();
    if (!!padrao !== !!marcado) { await box.locator('.p-checkbox-box').click(); await tela.pronto(p, 300); }
    for (const mp of materiasPrimas) {
      await tela.autocomplete(p, d.locator('input#materiaPrima'), mp.item, mp.item);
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
    const l = await t.banco.linha(`select f.ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO idf, c.ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO_COMPOSICAO idc
      from PRODUCAO_INTERNA_FORMULA_PRODUCAO f join ITEM_FILIAL x on x.ID_ITEM_FILIAL = f.ID_ITEM_FILIAL join ITEM i on i.ID_ITEM = x.ID_ITEM
      join PRODUCAO_INTERNA_FORMULA_PRODUCAO_COMPOSICAO c on c.ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO = f.ID_PRODUCAO_INTERNA_FORMULA_PRODUCAO
      where i.DESCRICAO = ? and c.DESCRICAO = ?`, [item, descricao]);
    return { idFormula: l ? Number(l.idf) : null, idComposicao: l ? Number(l.idc) : null, toasts: [...vistos] };
  },
};
