// Tela: Cadastros › Fiscal › Natureza de Operação (/fiscal/natureza-operacao/form?id=N) — campo "Forma de pagamento" (autocomplete múltiplo #formaPagamento).
// args: { natureza: 'OUTROS RECEBIMENTOS', forma: 'PIX', filial?: '1000', cstIbsCbs?: '000', classificacaoIbsCbs?: 'primeira opção' }  (natureza = descrição exata; forma = texto da opção, ex.: 'PIX', 'CARTÃO')
// Natureza legada (ex.: CT-E) pode ter CST/Classificação IBS CBS obrigatórios e vazios: o Salvar não grava (sem aviso). Se vier vazio e os args não forem passados, dá erro claro; com os args, preenche (devolve em tributoPreenchido).
// devolve { natureza, id, forma, antes:[...], depois:[...], jaTinha: bool, toasts, salvou }
// Só mexe pela tela: o id da URL é o ID_NATUREZA_OPERACAO_FILIAL (não o da natureza); vem do banco (leitura) apenas para abrir o cadastro certo; confere a descrição aberta antes de alterar.
module.exports = {
  async adicionarFormaPagamentoNatureza(t, { natureza, forma, filial, cstIbsCbs, classificacaoIbsCbs }) {
    const { p, tela } = t;
    // sem filial informada: usa a filial logada (se a tela ainda não mostra, a de menor código que tenha a natureza)
    if (!filial) filial = String(await p.locator('.toolbar-btn-empresa').first().innerText({ timeout: 5000 }).then(tela.limpo).catch(() => '')).replace(/\D+.*$/, '');
    const reg = await t.banco.linha('select nf.ID_NATUREZA_OPERACAO_FILIAL id from NATUREZA_OPERACAO_FILIAL nf join NATUREZA_OPERACAO n on n.ID_NATUREZA_OPERACAO = nf.ID_NATUREZA_OPERACAO join FILIAL f on f.ID_FILIAL = nf.ID_FILIAL where n.DESCRICAO = ? and (? = \'\' or f.FILIAL = ?) order by f.FILIAL limit 1', [natureza, filial, filial]);
    if (!reg) throw new Error(`natureza "${natureza}" não existe na filial ${filial}`);
    await tela.abrir(p, '/fiscal/natureza-operacao/form?id=' + reg.id);
    await tela.semLoader(p);
    await tela.pronto(p, 1500);
    await p.locator('input#descricao').waitFor({ timeout: 30000 });
    const aberta = await p.locator('input#descricao').inputValue();
    if (aberta.trim() !== natureza) throw new Error(`abriu "${aberta}" em vez de "${natureza}"`);
    const lerFormas = async () => (await p.locator('p-autocomplete#formaPagamento .p-autocomplete-token-label').allInnerTexts()).map(tela.limpo);
    const antes = await lerFormas();
    const jaTinha = antes.some((x) => x.toUpperCase().includes(String(forma).toUpperCase()));
    let toasts = [], salvou = false, tributoPreenchido = null;
    if (!jaTinha) {
      await tela.autocomplete(p, p.locator('p-autocomplete#formaPagamento input').first(), forma, forma);
      const apos = await lerFormas();
      if (!apos.some((x) => x.toUpperCase().includes(String(forma).toUpperCase()))) throw new Error(`"${forma}" não ficou na lista (tem: ${apos.join(' | ')})`);
      const pegar = async (id, codigo) => {
        await p.locator(`p-autocomplete#${id} button.p-autocomplete-dropdown`).click();
        await tela.pronto(p, 1200);
        const ops = p.locator('.p-autocomplete-panel:visible li');
        const op = codigo ? ops.filter({ hasText: new RegExp('^\\s*' + codigo) }).first() : ops.first();
        const txt = tela.limpo(await op.innerText());
        await op.click();
        await tela.pronto(p, 800);
        return txt;
      };
      if (await p.locator('p-autocomplete#cstIbsCbs.ng-invalid').count()) {
        if (!cstIbsCbs) throw new Error('CST IBS CBS é obrigatório e está vazio nesta natureza: o Salvar não grava. Informe cstIbsCbs (ex.: "000") para preencher');
        const cst = await pegar('cstIbsCbs', cstIbsCbs);
        const classif = await pegar('classificacaoTributariaIbsCbs', classificacaoIbsCbs);
        tributoPreenchido = { cst, classif };
      }
      await tela.botao(p, 'Salvar', { noDialogo: false });
      await tela.pronto(p, 2000);
      toasts = await tela.toasts(p);
      salvou = true;
    }
    await tela.abrir(p, '/fiscal/natureza-operacao/form?id=' + reg.id);
    await tela.semLoader(p);
    await tela.pronto(p, 1500);
    await p.locator('input#descricao').waitFor({ timeout: 30000 });
    const depois = await lerFormas();
    return { natureza, id: Number(reg.id), forma, antes, depois, jaTinha, toasts, salvou, tributoPreenchido };
  },
};
