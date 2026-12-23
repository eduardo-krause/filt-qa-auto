// Tela: Processos › Contábil › Exportar Movimentação (/contabil/exportador-movimentacao-contabil) — Layout Questor Sistemas Desktop
const tela = require('../../../motor/lib/tela');
const tef = require('../../_tef');
const rede = require('../../../motor/lib/rede');
const { lerZip } = require('./_apoio');

module.exports = {
  // Layout padrão = Layout Questor Sistemas Desktop › Data Inicial/Final › Gerar › diálogo "Seleção de Lançamentos" › Exportar › baixa o arquivo gerado.
  // args: { dataInicial, dataFinal ('dd/mm/aaaa'), tipoExportacao?: 'Empresa Individual (Sem Filial)' (rótulo do dropdown), apenasLancamentos?: [4, 5] (nº antes do hífen na coluna N. Lançamento; sem isso exporta todos os selecionados por padrão),
  //   exportar?: true (false só lê a seleção) }
  // devolve { selecao: [{ numero, dataLancamento, dataInclusao, valor, filial, historico, contaDebito, contaCredito }], selecionados (texto "N selecionado(s)"), mensagens: [{tipo, classe, texto}], errosApi,
  //   arquivo: { nome, bytes, arquivos: { 'lancamentos_contabeis.txt': [linhas], ... } (o .zip é aberto) } | null, dialogoFinal }  (as contas da seleção são os códigos REDUZIDOS do plano de contas)
  async lerExportacaoQuestor(t, a) {
    const { p } = t;
    const ini = Date.now();
    await tela.abrir(p, '/contabil/exportador-movimentacao-contabil');
    await tela.semLoader(p);
    await tef.observarMensagens(p);
    await tela.dropdown(p, p, 'Layout padrão', 'Layout Questor Sistemas Desktop');
    if (a.tipoExportacao) await tela.dropdown(p, p, 'Tipo exportação', a.tipoExportacao);
    await tela.data(p, p.locator('p-calendar#dataInicial input'), a.dataInicial);
    await tela.data(p, p.locator('p-calendar#dataFinal input'), a.dataFinal);
    const m0 = (await tef.mensagens(p)).length;
    await tela.botao(p, 'Gerar', { noDialogo: false }); await tela.pronto(p, 2000);
    const dlg = p.locator('.p-dialog:visible').filter({ hasText: 'Seleção de Lançamentos' }).last();
    const out = { selecao: [], mensagens: [], arquivo: null };
    if (!(await dlg.count())) {   // sem lançamentos / erro: devolve o que a tela disse
      out.mensagens = (await tef.mensagens(p)).slice(m0).map((m) => ({ tipo: m.tipo, classe: m.classe, texto: m.texto }));
      out.errosApi = rede.errosDesde(p, ini).slice(-8);
      out.dialogoFinal = await tela.textoDialogos(p); out.textoTela = tela.limpo(await p.locator('form').first().innerText()).slice(0, 400);
      return out;
    }
    const trs = dlg.locator('tbody tr');
    const n = await trs.count();
    for (let i = 0; i < n; i++) {
      const td = (await trs.nth(i).locator('td').allInnerTexts()).map(tela.limpo);
      out.selecao.push({ numero: td[1], dataLancamento: td[2], dataInclusao: td[3], valor: td[4], filial: td[5], historico: td[6], contaDebito: td[7], contaCredito: td[8] });
    }
    out.selecionados = (tela.limpo(await dlg.innerText()).match(/\d+ selecionado\(s\)/) || [null])[0];
    if (a.apenasLancamentos) {
      // todos vêm marcados por padrão: deixa marcadas só as linhas dos lançamentos pedidos (clica a caixa de cada linha que difere do desejado)
      for (let i = 0; i < n; i++) {
        const box = trs.nth(i).locator('.p-checkbox-box').first();
        const quer = a.apenasLancamentos.includes(Number(String(out.selecao[i].numero).split('-')[0]));
        const esta = (await box.getAttribute('aria-checked')) === 'true';
        if (quer !== esta) { await box.click(); await tela.pronto(p, 200); }
      }
      out.selecionados = (tela.limpo(await dlg.innerText()).match(/\d+ selecionado\(s\)/) || [null])[0];
    }
    if (a.exportar === false) return out;
    const m1 = (await tef.mensagens(p)).length;
    await tela.botao(p, 'Exportar', { escopo: dlg });
    // espera a resposta (toast de sucesso/erro ou o diálogo com o link de download)
    for (let i = 0; i < 40; i++) {
      await p.waitForTimeout(500);
      const ms = (await tef.mensagens(p)).slice(m1);
      if (ms.some((m) => m.tipo === 'toast') || (await p.locator('a[download]:visible, a[href^=blob]:visible').count())) break;
    }
    await tela.pronto(p, 800);
    out.mensagens = (await tef.mensagens(p)).slice(m0).filter((m) => !(m.tipo === 'dialogo' && /Seleção de Lançamentos/.test(m.texto))).map((m) => ({ tipo: m.tipo, classe: m.classe, texto: m.texto }));
    out.errosApi = rede.errosDesde(p, ini).slice(-8);
    out.dialogoFinal = await tela.textoDialogos(p);
    const link = p.locator('a[download]:visible, a[href^=blob]:visible').first();
    if (await link.count()) {
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), link.click()]);
      const chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
      const buf = Buffer.concat(chunks);
      const nome = dl.suggestedFilename();
      const zip = /\.zip$/i.test(nome) ? lerZip(buf) : null;
      out.arquivo = { nome, bytes: buf.length, arquivos: zip ? Object.fromEntries(Object.entries(zip).map(([k, v]) => [k, v.split(/\r?\n/).filter(Boolean)])) : { [nome]: buf.toString('latin1').split(/\r?\n/).filter(Boolean) } };
    }
    return out;
  },
};
