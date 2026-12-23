// Ajudantes do card "Certificado digital" do cadastro de Pessoa responsável técnico (app-certificado-digital) — não vira passo.
// Sem certificado: "Por favor, inclua um certificado digital" + botão Adicionar. Com certificado: grade Arquivo, Data validade, Documentos,
// Estabelecimentos, Ações (editar, lixeira). Diálogo "Certificado digital": #atribuicao (Documentos, multi), #filial (Estabelecimento, multi,
// link "Adicionar Todos"), upload .pfx (input[type=file]), #senhaCertificado, Cancelar/Salvar (.bt-certificado).
const card = (p) => p.locator('app-certificado-digital').first();
const dlg = (p) => p.locator('.p-dialog:visible').filter({ has: p.locator('.p-dialog-header', { hasText: 'Certificado digital' }) }).last();

async function ler(p) {
  const c = card(p);
  if (!(await c.count())) return { card: false };
  return c.evaluate((el) => {
    const t = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const linhas = [...el.querySelectorAll('table tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => t(td.innerText)).slice(0, 4));
    return { card: true, semCertificado: !!el.querySelector('.certificado-nao-incluido'), linhas, texto: t(el.innerText).slice(0, 300) };
  });
}

module.exports = { card, dlg, ler };
