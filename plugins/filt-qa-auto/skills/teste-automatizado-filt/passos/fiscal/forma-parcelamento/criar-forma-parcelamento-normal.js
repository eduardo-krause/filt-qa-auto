// Tela: Fiscal › Forma de Parcelamento (/fiscal/forma-parcelamento/form) — cria uma forma de parcelamento NORMAL (N parcelas, carência e dias entre parcelas) e devolve o que ficou no BANCO.
// args: { descricao: '30/60/90/120/150/180', parcelas: 6, carencia: 30, diasEntre: 30 }
// devolve { id (ID_FORMA_PARCELAMENTO), criou: bool (false se a descrição já existia), numeroParcelas, parcelasNoBanco, toasts }
module.exports = {
  async criarFormaParcelamentoNormal(t, { descricao, parcelas, carencia = 30, diasEntre = 30 }) {
    const { p, tela } = t;
    const ja = await t.banco.linha('select ID_FORMA_PARCELAMENTO id, NUMERO_PARCELAS n from FORMA_PARCELAMENTO where DESCRICAO = ?', [descricao]);
    if (ja) return { id: Number(ja.id), criou: false, numeroParcelas: Number(ja.n), toasts: [] };
    await tela.abrir(p, '/fiscal/forma-parcelamento/form');
    await p.locator('input#descricao').waitFor({ timeout: 30000 });
    await tela.digitar(p, p.locator('input#descricao'), descricao);
    await p.locator('#btn-gerar').click(); await tela.pronto(p, 800);
    const dlg = p.locator('.p-dialog:visible').last();
    await dlg.waitFor({ timeout: 10000 });
    await tela.digitar(p, dlg.locator('p-inputnumber[name=numeroParcelas] input').first(), String(parcelas));
    await tela.digitar(p, dlg.locator('p-inputnumber[name=diasCarencia] input').first(), String(carencia));
    if (parcelas > 1) await tela.digitar(p, dlg.locator('p-inputnumber[name=diasEntreParcelas] input').first(), String(diasEntre));
    await p.locator('#btn-modal-gerar').click(); await tela.pronto(p, 800);
    await p.getByRole('button', { name: 'Salvar', exact: true }).first().click(); await tela.pronto(p, 1500);
    const toasts = await tela.toasts(p);
    const f = await t.banco.linha('select ID_FORMA_PARCELAMENTO id, NUMERO_PARCELAS n from FORMA_PARCELAMENTO where DESCRICAO = ?', [descricao]);
    if (!f) throw new Error(`a forma de parcelamento "${descricao}" não foi gravada (toasts: ${toasts.join(' | ') || 'nenhum'})`);
    const n = Number(await t.banco.valor('select count(*) from FORMA_PARCELAMENTO_NORMAL where ID_FORMA_PARCELAMENTO = ?', [f.id]));
    return { id: Number(f.id), criou: true, numeroParcelas: Number(f.n), parcelasNoBanco: n, toasts };
  },
};
