// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N) — card Motorista
const k = require('./_cnh');
const { c } = k;

module.exports = {
  // Abre a pessoa (motorista), Anexar CNH › escolhe o arquivo de imagem › Fechar › Salvar a pessoa › reabre a imagem e lê o que a tela usa.
  // Serve também para TROCAR a imagem (escolher outro arquivo sobre a existente).
  // args: { id, arquivo: 'C:/.../cnh.png' }
  // devolve { avisosAoEscolher, salvar: { toasts, dialogos, errosApi, camposObrigatorios }, rede: [chamadas], imagem: { src, carregou, largura, botao } }
  async anexarCnh(t, { id, arquivo }) {
    const { p, tela } = t;
    if (!id || !arquivo) throw new Error('informe args.id e args.arquivo');
    const obs = k.observarRede(p);
    try {
      await c.abrirPessoa(t, id);
      const d = await k.abrirDialogo(t);
      await tela.fecharToasts(p);
      await d.locator('p-fileupload input[type=file], .p-fileupload input[type=file]').first().setInputFiles(arquivo);
      await tela.pronto(p, 1500);
      const avisosAoEscolher = await tela.toasts(p);
      await k.fecharDialogo(t);
      const salvar = await c.salvar(t, { espera: 3000 });
      await k.abrirDialogo(t); await p.waitForTimeout(1500);
      const imagem = await k.lerDialogo(t);
      await k.fecharDialogo(t);
      return { avisosAoEscolher, salvar: { toasts: salvar.toasts, dialogos: salvar.dialogos, errosApi: salvar.errosApi, camposObrigatorios: salvar.camposObrigatorios }, rede: obs.lista, imagem };
    } finally { obs.parar(); }
  },
};
