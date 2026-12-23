// Ajudantes da CNH do motorista no cadastro de Pessoa (não vira passo).
// Botão "Anexar CNH" (card Motorista) abre p-dialog "Imagem do documento": img#imagemDocumentoCnh, ícone x (img.close, limpa a imagem),
// p-fileUpload#fileUploadDocumentoCnh (mode basic, input[type=file], accept image/*) e botão Fechar. O upload só vai quando a pessoa é salva.
const c = require('./_complemento');
const { limpo } = require('../../_comum');

const dlg = (p) => p.locator('.p-dialog:visible').filter({ has: p.locator('.p-dialog-header', { hasText: 'Imagem do documento' }) }).last();

async function abrirDialogo(t) {
  const { p, tela } = t;
  await p.getByRole('button', { name: 'Anexar CNH', exact: true }).first().click();
  const d = dlg(p); await d.waitFor({ timeout: 10000 }); await tela.pronto(p, 600);
  return d;
}

// Lê o que o diálogo mostra: src da imagem, se carregou (naturalWidth) e o nome no botão de escolher arquivo.
async function lerDialogo(t) {
  const { p } = t; const d = dlg(p);
  return d.evaluate((el) => {
    const i = el.querySelector('img#imagemDocumentoCnh');
    const b = el.querySelector('.p-fileupload-choose .p-button-label');
    return { src: i ? i.getAttribute('src') : null, carregou: i ? i.complete && i.naturalWidth > 0 : null, largura: i ? i.naturalWidth : null, botao: b ? b.innerText.trim() : null, texto: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) };
  });
}

async function fecharDialogo(t) {
  const { p, tela } = t; const d = dlg(p);
  await d.getByRole('button', { name: 'Fechar', exact: true }).click(); await tela.pronto(p, 500);
  if (await d.count()) throw new Error('o diálogo "Imagem do documento" não fechou no Fechar');
}

// Observa as chamadas de rede que a tela faz para gravar/ler a imagem (só informação: a URL que a tela usa).
function observarRede(p, filtro = /pessoa\/(upload-imagem|media-link|pessoa-cnh|remove|delete)|\.amazonaws\.com|storage\.googleapis/i) {
  const lista = [];
  const on = (r) => { if (filtro.test(r.url())) lista.push(r.method() + ' ' + r.url().replace(/^https?:\/\/[^/]*viasoftcloud\.com\.br/, '')); };
  p.on('request', on);
  return { lista, parar: () => p.off('request', on) };
}

module.exports = { observarRede, c, dlg, abrirDialogo, lerDialogo, fecharDialogo, limpo };
