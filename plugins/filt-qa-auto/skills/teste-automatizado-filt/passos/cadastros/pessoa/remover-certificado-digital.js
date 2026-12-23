// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N) — card Certificado digital (responsável técnico)
const c = require('./_complemento');
const k = require('./_cnh');
const cert = require('./_certificado');

module.exports = {
  // Abre a pessoa, clica na lixeira do certificado, confirma (Excluir) e salva a pessoa.
  // args: { id }  devolve { antes, dialogos, avisos, salvar: { toasts, dialogos, errosApi }, depois, rede }
  async removerCertificadoDigital(t, { id }) {
    const { p, tela } = t;
    if (!id) throw new Error('informe args.id');
    const obs = k.observarRede(p, /certificado|\.amazonaws\.com|storage\.googleapis/i);
    try {
      await c.abrirPessoa(t, id);
      await cert.card(p).waitFor({ timeout: 15000 });
      const antes = await cert.ler(p);
      if (antes.semCertificado) throw new Error('a pessoa não tem certificado digital para remover');
      const tr = cert.card(p).locator('table tbody tr').first();
      await tr.hover();
      await tr.locator('app-remover .ph-trash, app-remover [class*=trash], app-remover i').first().click(); await tela.pronto(p, 600);
      const dialogos = await tela.textoDialogos(p);
      await tela.confirmar(p, ['Excluir', 'Sim', 'Confirmar']);
      await tela.pronto(p, 1000);
      const avisos = await tela.toasts(p);
      // o toast "Registro removido" fica por cima do Salvar: espera ele sumir (como a pessoa faz)
    for (let i = 0; i < 30 && (await p.locator('.p-toast-message').count()); i++) await p.waitForTimeout(500);
    const s = await c.salvar(t, { espera: 2500 });
      return { antes, dialogos, avisos, salvar: { toasts: s.toasts, dialogos: s.dialogos, errosApi: s.errosApi }, depois: await cert.ler(p), rede: obs.lista };
    } finally { obs.parar(); }
  },
};
