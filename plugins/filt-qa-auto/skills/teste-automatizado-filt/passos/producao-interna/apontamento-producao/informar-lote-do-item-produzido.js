// Tela: Processos › Produção Interna › Apontamento de Produção — lotes do Item produzido (item que controla lote)
const ap = require('./_apoio');

module.exports = {
  // Depois do Carregar, no card Produção › Item produzido: ícone de lote (ph-check-square-offset) → diálogo "Lote" → Novo → "Número do lote", Data validade, Quantidade → Salvar → Fechar.
  // args: { lotes: [{ numero, validade? 'dd/mm/aaaa' (padrão hoje+365), fabricacao? (padrão: a que a tela sugere), quantidade, casas = 0 }] }
  // → { lotes: [{ numero, quantidade }], textoItem (célula de lotes do item produzido depois), avisos }
  async informarLoteDoItemProduzido(t, { lotes }) {
    const { p, tela } = t;
    const linha = p.locator('table.tabela-itens tbody tr').first();
    const celula = () => linha.locator('.lote-cell').first();
    await linha.locator('.lote-icon').first().click(); await tela.pronto(p, 800);
    const lista = p.locator('.p-dialog:visible').filter({ has: p.getByRole('button', { name: 'Novo', exact: true }) }).last();
    await lista.waitFor({ timeout: 10000 });
    for (const lo of lotes) {
      await lista.getByRole('button', { name: 'Novo', exact: true }).click(); await tela.pronto(p, 700);
      const d = p.locator('.p-dialog:visible').filter({ has: p.locator('input#numeroLote') }).last();
      await d.waitFor({ timeout: 10000 });
      await tela.digitar(p, d.locator('input#numeroLote'), String(lo.numero));
      if (lo.fabricacao) await tela.data(p, d.locator('input[name=dataFabricacao]'), lo.fabricacao);
      await tela.data(p, d.locator('input[name=dataValidade]'), lo.validade || ap.dataBr(365));
      await tela.digitar(p, d.locator('input[name=quantidade]'), tela.qtd(lo.quantidade, lo.casas || 0), { atraso: 80 });
      await d.getByRole('button', { name: 'Salvar', exact: true }).click(); await tela.pronto(p, 1200);
      const avisos = await tela.toasts(p);
      if (await d.isVisible().catch(() => false)) throw new Error(`o diálogo do lote ${lo.numero} não fechou ao Salvar (${avisos.join(' | ') || 'sem aviso'})`);
    }
    await lista.getByRole('button', { name: 'Fechar', exact: true }).click(); await tela.pronto(p, 800);
    return { lotes: lotes.map((l) => ({ numero: l.numero, quantidade: l.quantidade })), textoItem: tela.limpo(await celula().innerText().catch(() => '')) };
  },
};
