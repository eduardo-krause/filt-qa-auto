// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N) — Dados Adicionais › ANEXOS
const c = require('./_complemento');
const d = require('./_documentos');
const k = require('./_cnh');
const { limpo } = require('../../_comum');

module.exports = {
  // Abre a pessoa, Dados Adicionais › Adicionar › escolhe o Tipo Documento e os arquivos › Adicionar (rodapé) › Salvar a pessoa.
  // args: { id, tipo: 'DECLARAÇÃO', arquivos: ['C:/.../comprovante.pdf', ...], salvarPessoa?: true }
  // devolve { avisos (toasts/diálogos ao adicionar), salvar, anexos (grade depois), rede }
  async anexarDocumentoDaPessoa(t, { id, tipo, arquivos, salvarPessoa = true }) {
    const { p, tela } = t;
    if (!id || !tipo || !arquivos || !arquivos.length) throw new Error('informe args.id, args.tipo e args.arquivos');
    const obs = k.observarRede(p, /documentos-anexados|pessoa-documento|\.amazonaws\.com|storage\.googleapis/i);
    try {
      await c.abrirPessoa(t, id);
      await p.locator('.dados-adicionais-add').first().scrollIntoViewIfNeeded();
      await p.locator('button[title="Adicionar"]:has(.dados-adicionais-add)').first().click(); await tela.pronto(p, 600);
      const dlg = p.locator('.p-dialog:visible').filter({ has: p.locator('.p-dialog-header', { hasText: 'Anexar documentos' }) }).last();
      await dlg.waitFor({ timeout: 10000 });
      await tela.autocomplete(p, dlg.locator('input#tipoDocumento').first(), tipo);
      await dlg.locator('p-fileupload input[type=file], .p-fileupload input[type=file]').first().setInputFiles(arquivos); await tela.pronto(p, 800);
      const avisosEscolha = await tela.toasts(p);
      const ini = Date.now();
      await dlg.locator('div.d-flex-end-dialog button, .d-flex-end-dialog button').filter({ hasText: /^\s*Adicionar\s*$/ }).first().click();
      let avisos = [];
      for (let i = 0; i < 20; i++) { await p.waitForTimeout(500); avisos = [...new Set([...avisos, ...(await tela.toasts(p))])]; if (!(await dlg.count())) break; }
      await tela.pronto(p, 1000);
      const dialogosDepois = await tela.textoDialogos(p);
      let salvar = null;
      if (salvarPessoa) { const s = await c.salvar(t, { espera: 2500 }); salvar = { toasts: s.toasts, dialogos: s.dialogos, errosApi: s.errosApi }; }
      return { avisosEscolha, avisos, dialogosDepois, salvar, anexos: await d.linhas(p), rede: obs.lista };
    } finally { obs.parar(); }
  },
};
