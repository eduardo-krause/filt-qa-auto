// Tela: Cadastros › Pessoa (/fiscal/pessoa/form, cadastro novo)
const c = require('./_complemento');
const { limpo } = require('../../_comum');

module.exports = {
  // Abre cadastro novo de pessoa física, informa CPF e Nome, adiciona as atribuições pelo campo Atribuição (digita e clica na opção),
  // preenche o complemento principal, o endereço e (se Motorista) os dados da CNH, e salva.
  // args: { cpf, nome, atribuicoes: ['Motorista'], perfil, email, indicador?, endereco?, cnh?: { numero, cidade, validade, categoria }, rg?, salvar?: true }
  // devolve { id (do banco, pelo CPF; null se não gravou), salvar, atribuicoes (fichas da tela depois de escolher) }
  async incluirPessoaComAtribuicao(t, { cpf, nome, atribuicoes = [], perfil, email, indicador, endereco, cnh, rg, salvar = true }) {
    const { p, tela, banco } = t;
    if (!cpf || !nome) throw new Error('informe args.cpf e args.nome');
    await tela.abrir(p, '/fiscal/pessoa/form');
    const ident = p.locator('input#identificacao').first();
    await ident.waitFor({ timeout: 30000 });
    await tela.digitar(p, ident, cpf);
    await c.tv(p, 1).waitFor({ state: 'attached', timeout: 30000 });
    const modal = p.locator('.p-dialog.consulta-receita-federal:visible').first();
    await modal.waitFor({ timeout: 4000 }).catch(() => {});
    if (await modal.count()) { await modal.getByRole('button', { name: 'Cancelar', exact: true }).click(); await tela.pronto(p, 400); }
    await tela.digitar(p, p.locator('input#nome-cpf').first(), nome);
    // Atribuição (autocomplete com fichas): digita parte do nome e clica na linha igual ao texto
    for (const a of atribuicoes) {
      const inp = p.locator('input#atribuicao-cpf:visible').first();
      await inp.scrollIntoViewIfNeeded(); await inp.click();
      await p.keyboard.type(a.slice(0, 4), { delay: 60 }); await tela.pronto(p, 700);
      const ops = p.locator('.p-autocomplete-panel:visible li');
      await ops.first().waitFor({ timeout: 8000 }).catch(() => {});
      const textos = (await ops.allInnerTexts()).map(limpo);
      const i = textos.findIndex((x) => x.toLowerCase() === a.toLowerCase());
      if (i < 0) throw new Error(`atribuição "${a}" não está na lista (tem: ${textos.join(' | ') || 'nenhuma'})`);
      await ops.nth(i).click(); await tela.pronto(p, 500);
    }
    const fichas = (await p.locator('p-autocomplete:has(#atribuicao-cpf) .p-autocomplete-token-label').allInnerTexts()).map(limpo);
    for (const a of atribuicoes) if (!fichas.some((f) => f.toLowerCase() === a.toLowerCase())) throw new Error(`o clique em "${a}" não colocou a ficha na Atribuição (fichas: ${fichas.join(', ')})`);
    // RG: obrigatório para a atribuição Consulente (campo da seção Pessoa)
    if (rg) await tela.digitar(p, p.locator('input#rg, input[name=rg]').first(), rg);
    await c.preencherGeral(t, 1, { perfil, email, indicador });
    if (endereco) {
      const b = c.card(p, 1).locator('button[title="Adicionar endereço"]').first();
      await b.scrollIntoViewIfNeeded(); await b.click(); await tela.pronto(p, 400);
      const dlg = p.locator('.p-dialog:visible').filter({ has: p.locator('.p-dialog-header', { hasText: 'Endereço' }) }).last();
      await dlg.waitFor({ timeout: 10000 });
      await c.preencherEndereco(t, dlg, { tipo: 'Principal', ...endereco });
      // Latitude/Longitude: obrigatórias para algumas atribuições (ex.: Consulente); campos do diálogo Endereço
      for (const [chave, id] of [['latitude', 'latitude'], ['longitude', 'longitude']]) {
        if (endereco[chave] !== undefined) await tela.digitar(p, dlg.locator(`input#${id}, input[name=${id}]`).first(), endereco[chave], { tab: true });
      }
      await c.salvarDialogoEndereco(t, dlg);
    }
    if (cnh) {
      await tela.digitar(p, p.locator('input#numeroRegistroCnh').first(), cnh.numero);
      if (cnh.cidade) {
        const ci = p.locator('input#cidadeCnh').first();
        await ci.click(); await ci.fill(''); await p.keyboard.type(cnh.cidade.slice(0, 12), { delay: 50 }); await tela.pronto(p, 600);
        const ls = p.locator('.p-autocomplete-panel:visible li'); await ls.first().waitFor({ timeout: 8000 }).catch(() => {});
        const tx = (await ls.allInnerTexts()).map(limpo);
        const k = tx.findIndex((x) => new RegExp(`${cnh.uf || '[A-Z]{2}'}\\s*${cnh.cidade}$`, 'i').test(x));
        if (k < 0) throw new Error(`cidade da CNH "${cnh.cidade}" não está no autocomplete (opções: ${tx.join(' | ') || 'nenhuma'})`);
        await ls.nth(k).click(); await tela.pronto(p, 400);
      }
      if (cnh.validade) await tela.data(p, p.locator('p-calendar#dataValidadeCnh input').first(), cnh.validade);
      if (cnh.categoria) {
        const d = p.locator('p-dropdown#categoriaCnh .p-dropdown').first();
        await d.scrollIntoViewIfNeeded(); await d.click(); await tela.pronto(p, 300);
        const op = p.locator('li.p-dropdown-item:visible').filter({ hasText: new RegExp(`^\\s*${cnh.categoria}\\s*$`) }).first();
        if (!(await op.count())) throw new Error(`categoria "${cnh.categoria}" não está na lista da CNH`);
        await op.click(); await tela.pronto(p, 300);
      }
    }
    if (!salvar) return { id: null, salvar: null, atribuicoes: fichas };
    const s = await c.salvar(t, { espera: 3000 });
    const id = await banco.valor('select ID_PESSOA from PESSOA where IDENTIFICACAO = ? order by ID_PESSOA desc limit 1', [String(cpf).replace(/\D/g, '')]);
    return { id, salvar: s, atribuicoes: fichas };
  },
};
