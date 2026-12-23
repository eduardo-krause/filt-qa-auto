// Ajudantes dos cenários da Nota Fiscal (não é passo).
const tela = require('../../../motor/lib/tela');

const limpo = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const numeroBr = (s) => Number(String(s || '').replace(/[^\d,-]/g, '').replace(',', '.')) || 0;

// Campo numérico com máscara (currencyMask): descobre as casas decimais pelo valor que o campo mostra (ex.: "0,000" = 3),
// digita só os dígitos e confere o que ficou. Diferente do pedido → erro com o valor da tela.
async function digitarQtd(t, inp, valor, rotulo = 'campo', casasPadrao = 0) {
  const { p } = t;
  await inp.waitFor({ timeout: 20000 });
  const atual = (await inp.inputValue()).trim();
  const casas = /,(\d+)\s*$/.test(atual) ? atual.match(/,(\d+)\s*$/)[1].length : casasPadrao;
  await tela.digitar(p, inp, tela.qtd(valor, casas), { atraso: 80 });
  const ficou = (await inp.inputValue()).trim();
  if (Math.abs(numeroBr(ficou) - Number(valor)) > 0.0001) throw new Error(`${rotulo}: digitado ${valor}, o campo ficou "${ficou}" (casas lidas: ${casas}, antes: "${atual}")`);
  return ficou;
}

// Abre a nota pelo form (/nota/nota-fiscal/form?id=N), esperando o carregamento.
async function abrirNota(t, id) {
  const { p } = t;
  await tela.abrir(p, '/nota/nota-fiscal');
  await tela.abrir(p, '/nota/nota-fiscal/form?id=' + id);
  await tela.semLoader(p, 30000);
  await tela.pronto(p, 1500);
  await p.locator('button:has-text("Salvar")').first().waitFor({ timeout: 60000 });
}

module.exports = { limpo, numeroBr, digitarQtd, abrirNota };
