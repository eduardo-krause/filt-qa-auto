// Cria lançamentos financeiros (natureza OUTROS PAGAMENTOS) com acerto em Dinheiro na conta 0026317-6.
// args: { de, ate, retomarDialogo?: true (1º item já está com o Acerto aberto) }
const fs = require('fs'), os = require('os'), path = require('path');
const dir = path.join(os.homedir(), '.claude/historico-validacoes/NMTZ-11922/automacao');
let itens = [];
const feitosArq = path.join(dir, 'lancamentos-recebimentos-feitos.json');
const brl = (v) => v.toFixed(2).replace('.', ',');
const lim = (x) => x.replace(/\s+/g, ' ').trim();

async function escolher(p, inp, txt, alvo) {
  await inp.click(); await inp.fill(''); await p.keyboard.type(txt, { delay: 50 });
  const ops = p.locator('.p-autocomplete-panel:visible li, li[role=option]:visible').filter({ hasText: alvo });
  await ops.first().waitFor({ timeout: 15000 });
  await ops.first().click(); await p.waitForTimeout(500);
}
const campo = (esc, rot) => esc.locator(`label:visible:has-text("${rot}")`).first().locator('xpath=following::input[1]');

module.exports = async (p, args) => {
  itens = args.itens;
  const feitos = fs.existsSync(feitosArq) ? JSON.parse(fs.readFileSync(feitosArq)) : [];
  const log = [];
  for (let i = 0; i < itens.length; i++) {
    if (feitos.find(f => f.i === i)) { log.push({ i, pulou: 'já feito' }); continue; }
    const it = itens[i];
    if (!(i === args.de && args.retomarDialogo)) {
      await p.goto(new URL('/financeiro/lancamento-financeiro/form', p.url()).href); 
      await p.waitForSelector('label:has-text("Natureza Operação")', { timeout: 30000 }); await p.waitForTimeout(1500);
      await escolher(p, campo(p, 'Natureza Operação'), 'OUTROS RECEBIMENTOS', 'OUTROS RECEBIMENTOS');
      await escolher(p, campo(p, 'Pessoa'), 'SOLLO AGROINSUMOS', 'SOLLO AGROINSUMOS AGROPECUARIOS LTDA');
      await escolher(p, campo(p, 'Conta Contábil'), 'OUTRAS RECEITAS OPER', 'OUTRAS RECEITAS OPERACIONAIS');
      const dt = p.locator('#dataLancamento input, input#dataLancamento').first();
      await dt.click(); await p.keyboard.press('Control+A'); await p.keyboard.type(it.data, { delay: 30 }); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      const v = campo(p, 'Valor Lançamento'); await v.click(); await p.keyboard.press('Control+A'); await p.keyboard.type(brl(it.valor).replace(',', ''), { delay: 30 }); await p.waitForTimeout(500);
      const ant = { data: await dt.inputValue(), valor: await v.inputValue() };
      if (ant.data !== it.data || !ant.valor.replace(/\./g, '').includes(brl(it.valor))) throw new Error(`item ${i}: tela com data ${ant.data} / valor ${ant.valor}, esperado ${it.data} / ${brl(it.valor)}`);
      await p.getByRole('button', { name: 'Salvar', exact: true }).first().click();
    }
    const dlg = p.locator('.p-dialog:visible').filter({ hasText: 'Acerto Financeiro' }).last();
    await dlg.waitFor({ timeout: 30000 });
    await dlg.getByText('Dinheiro', { exact: true }).first().click(); await p.waitForTimeout(1500);
    await escolher(p, campo(dlg, 'Conta Bancária/Caixa'), '0026317', '0026317-6');
    const valorAcerto = await campo(dlg, 'Valor').inputValue();
    if (!valorAcerto.replace(/\./g, '').includes(brl(it.valor))) throw new Error(`item ${i}: valor do acerto ${valorAcerto}`);
    await dlg.getByRole('button', { name: 'Salvar', exact: true }).first().click(); await p.waitForTimeout(1500);
    const resumo = lim(((await dlg.innerText()).match(/Total Pago[\s\S]{0,60}/) || [''])[0]);
    await dlg.getByRole('button', { name: 'Concluir', exact: true }).first().click(); await p.waitForTimeout(2500);
    await p.getByRole('button', { name: 'Salvar', exact: true }).last().click();
    const ok = p.locator('.p-dialog:visible').filter({ hasText: 'Salvo com sucesso' }).last();
    await ok.waitFor({ timeout: 30000 });
    await ok.getByRole('button', { name: 'Fechar', exact: true }).click(); await p.waitForTimeout(1200);
    const toasts = (await p.locator('.p-toast-message:visible').allInnerTexts()).map(lim);
    const dialogos = (await p.locator('.p-dialog:visible').allInnerTexts()).map(lim).map(x => x.slice(0, 200));
    feitos.push({ i, data: it.data, valor: it.valor, resumo, toasts, dialogos });
    fs.writeFileSync(feitosArq, JSON.stringify(feitos, null, 1));
    log.push({ i, data: it.data, valor: it.valor, resumo, toasts, dialogos });
    if (dialogos.length) break; // diálogo inesperado: parar para eu olhar
  }
  return log;
};
