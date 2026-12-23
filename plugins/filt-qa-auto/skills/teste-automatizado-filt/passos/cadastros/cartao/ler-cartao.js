// Tela: Cadastros › Financeiro › Cartão (/financeiro/cartao/form?id=<ID_CARTAO>) — LÊ a tela recém-aberta (não o banco).
// args: { cartao: ID_CARTAO }
// devolve { descricao, dias, tipo, operadora, administradora, bandeira,
//   filiais: { '1000': { multiplas, taxa, taxaDesabilitada, ativo, contas:{filial,conta,contaTaxa,contaReceber}, faixas:[{de,ate,taxa,texto}],
//                        padrao:{existe,quantidade,bloqueado,taxa,taxaTexto,temLixeira,tooltip}, temLinha999 (=há 999 FORA da linha padrão), temCampoModalidade, temLixeiraPorLinha, temBotaoAdicionar } } }
const ap = require('./_apoio');

const num = (s) => { const x = parseFloat(String(s).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')); return isNaN(x) ? null : x; };

module.exports = {
  async lerCartao(t, { cartao }) {
    const { p, tela } = t;
    await ap.abrirForm(t, cartao);
    const tipo = await p.evaluate(() => { const c = document.querySelector('input[value=CREDITO]'); const d = document.querySelector('input[value=DEBITO]'); return c && c.checked ? 'CREDITO' : d && d.checked ? 'DEBITO' : null; });
    const out = {
      descricao: await p.locator('#descricao').inputValue(), dias: num(await p.locator('#diasRecebimento').inputValue()), tipo,
      operadora: await p.locator('#operadora').inputValue(), administradora: await p.locator('#administradora').inputValue(), bandeira: await p.locator('#bandeira').inputValue(),
      filiais: {},
    };
    const cab = await ap.cabecalhosDasFiliais(t);
    for (let i = 0; i < cab.length; i++) {
      await ap.expandir(t, i);
      const tab = ap.tabFilial(t, i);
      const cod = (cab[i].match(/^(\d+)\s*-/) || [])[1] || cab[i];
      const multiplas = await ap.marcadoMultiplas(t, i);
      const taxaInp = p.locator('#taxaCartao' + i);
      const faixas = (await ap.linhasDeFaixas(t, i)).map(({ de, ate, taxa, texto }) => ({ de, ate, taxa, texto }));
      const lixeiras = await ap.trsFaixas(t, i).locator('i.ph-trash').count();
      const tabTexto = tela.limpo(await tab.innerText());
      out.filiais[cod] = {
        cabecalho: cab[i], multiplas, taxa: num(await taxaInp.inputValue()), taxaDesabilitada: await taxaInp.isDisabled(),
        ativo: await ap.ativoFilial(t, i),
        contas: { filial: await p.locator('#filial' + i).inputValue(), conta: await p.locator('#portadorRecebimento' + i).inputValue(),
          contaTaxa: await p.locator('#contaContabilTaxaCartao' + i).inputValue(), contaReceber: await p.locator('#contaContabilCartao' + i).inputValue() },
        faixas,
        padrao: multiplas ? await ap.linhaPadrao(t, i) : { existe: false },
        // linha padrão (999 bloqueado) é da tela nova e fica em 'padrao'; temLinha999 só acusa 999 dentro de faixa
        temLinha999: faixas.some((f) => f.ate === 999 || f.de === 999),
        temCampoModalidade: /Modalidade/i.test(tabTexto) || (await tab.locator('label:has-text("Modalidade")').count()) > 0,
        temLixeiraPorLinha: faixas.length > 0 && lixeiras === faixas.length,
        temBotaoAdicionar: await tela.temBotao(p, 'Adicionar', tab),
      };
    }
    return out;
  },
};
