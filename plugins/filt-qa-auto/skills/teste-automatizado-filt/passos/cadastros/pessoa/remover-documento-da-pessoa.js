// Tela: Cadastros › Pessoa (/fiscal/pessoa/form?id=N) — Dados Adicionais › ANEXOS
const c = require('./_complemento');
const d = require('./_documentos');
const semExt = (n) => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim().toLowerCase(); // a grade mostra a Descrição sem a extensão

module.exports = {
  // Abre a pessoa, clica na lixeira do anexo pelo nome, confirma e salva a pessoa.
  // args: { id, nome }  devolve { avisos, dialogos, salvar, anexos (grade depois) }
  async removerDocumentoDaPessoa(t, { id, nome }) {
    const { p, tela } = t;
    if (!id || !nome) throw new Error('informe args.id e args.nome');
    await c.abrirPessoa(t, id);
    const todas = await d.linhas(p);
    const i = todas.findIndex((l) => semExt(l.nome) === semExt(nome));
    if (i < 0) throw new Error(`anexo "${nome}" não está na grade (tem: ${todas.map((l) => l.nome).join(' | ') || 'vazia'})`);
    const tr = d.lista(p).locator('table tbody tr').nth(i);
    await tr.hover(); await tr.locator('app-remover .ph-trash, app-remover [class*=trash], app-remover i').first().click(); await tela.pronto(p, 600);
    const dialogos = await tela.textoDialogos(p);
    await tela.confirmar(p, ['Sim', 'Confirmar', 'Excluir', 'Remover']);
    await tela.pronto(p, 1000);
    const avisos = await tela.toasts(p);
    // o toast "Registro removido" fica por cima do Salvar: espera ele sumir (como a pessoa faz)
    for (let i = 0; i < 30 && (await p.locator('.p-toast-message').count()); i++) await p.waitForTimeout(500);
    const s = await c.salvar(t, { espera: 2500 });
    return { dialogos, avisos, salvar: { toasts: s.toasts, dialogos: s.dialogos, errosApi: s.errosApi }, anexos: await d.linhas(p) };
  },
};
