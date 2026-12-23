// Tela: Processos › Produção Interna › Apontamento de Produção — criar um apontamento (com ou sem ordem de produção vinculada)
const ap = require('./_apoio');
const vinc = require('./vincular-ordem-de-producao');
const conf = require('./preencher-configuracao-do-apontamento');
const carr = require('./carregar-producao');

const p0 = (t) => t.p;

module.exports = {
  // Com ordem: Ordem de produção → Buscar (preenche Setor/Natureza/Item/Local) → Quantidade produzida e Data → Carregar → Salvar.
  // Sem ordem: Setor, Item, Local, Quantidade, Data → Carregar → Salvar.
  // args: { ordem?, via = 'lista', setor, natureza, item, local, quantidade, casas = 0, data = hoje, carregar = true, salvar = true, novo = true, lotes? }
  //   lotes: [{ numero, quantidade, validade? }] = lote(s) do item produzido (item que controla lote). Se o item controla lote e `lotes` não veio, cria 1 lote com a quantidade toda (numero = 'AP' + últimos 8 dígitos do relógio).
  // → { id (lido do BANCO; null se não gravou), status ('salvo'|'recusado'|'desabilitado'|'nao-salvou'), toasts (do Salvar), dialogos, vinculo (retorno do Buscar), toastsCarregar, materiasPrimas, formula, itemProduzido (texto da subseção Item produzido) }
  async criar(t, args) {
    const { ordem, via = 'lista', setor, natureza, item, local, quantidade, casas = 0, data, carregar = true, salvar = true, novo = true, lotes } = args;
    const out = { id: null, status: 'nao-salvou', toasts: [], dialogos: [], vinculo: null, toastsCarregar: [], materiasPrimas: [], formula: null };
    if (ordem) out.vinculo = await vinc.vincularOrdem(t, { ordem, via, novo });
    else if (novo) await ap.abrirNovo(t);
    await conf.preencherConfiguracao(t, { setor, natureza, item, local, quantidade, casas, data: data || ap.dataBr(0) });
    if (carregar) {
      const c = await carr.carregar(t, {});
      out.toastsCarregar = c.toasts; out.materiasPrimas = c.materiasPrimas; out.formula = c.formula; out.itemProduzido = c.itemProduzido;
      const controla = (await p0(t).locator('table.tabela-itens tbody tr').first().locator('.lote-icon').count()) > 0;
      if (controla && (lotes || salvar)) {
        const lt = lotes || [{ numero: 'AP' + String(Date.now()).slice(-8), quantidade, casas }];
        const il = await require('./informar-lote-do-item-produzido').informarLoteDoItemProduzido(t, { lotes: lt.map((l) => ({ casas, ...l })) });
        out.lotesInformados = il.lotes; out.textoLoteItem = il.textoItem;
      }
    }
    if (salvar) {
      const s = await require('./salvar-apontamento').salvar(t);
      out.status = s.status; out.toasts = s.toasts; out.dialogos = s.dialogos; out.id = s.id;
    }
    return out;
  },
};
