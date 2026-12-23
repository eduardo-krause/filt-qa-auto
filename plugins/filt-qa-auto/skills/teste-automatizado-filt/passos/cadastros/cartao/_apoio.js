// Tela: Cadastros › Financeiro › Cartão (/financeiro/cartao  e  /financeiro/cartao/form?id=<ID_CARTAO>) — ajudantes dos cenários desta tela (não é cenário)
// Estrutura da tela: cabeçalho do cartão (#descricao, #diasRecebimento, autocompletes #operadora/#administradora/#bandeira, rádio Crédito/Débito)
// + "Dados por Filial": um acordeão por filial, campos com sufixo do índice da filial (#filial0, #portadorRecebimento0, #taxaCartao0,
//   #contaContabilTaxaCartao0, #contaContabilCartao0, #habilitarMultiplasTaxas0) e, com o checkbox marcado, a grade de faixas (3 inputs por linha: de, até, taxa).

const ROTA = '/financeiro/cartao/form';

async function abrirForm(t, id) {
  const { p, tela } = t;
  await tela.abrir(p, ROTA + (id ? '?id=' + id : ''));
  await tela.semLoader(p);
  await tela.pronto(p, 600);
  if (/\/401/.test(p.url())) throw new Error('a tela do cartão caiu em /401 (sem permissão ou filial logada diferente)');
}

// O acordeão da filial tem o título '<código> - <nome>' (ou 'Selecionar uma Filial' enquanto nova); os outros (Cartão, Dados por Filial, Diferentes Taxas...) não contam.
const ehCabecalhoDeFilial = (h) => /^\d+\s*-/.test(h) || /^Selecionar uma Filial/i.test(h);

// Cabeçalhos dos acordeões de filial, na ordem da tela (índice = sufixo dos ids). Ex.: ['1000 - BASE KRAUSE', 'Selecionar uma Filial'].
async function cabecalhosDasFiliais(t) {
  const hs = (await t.p.locator('.p-accordion-header').allInnerTexts()).map((x) => t.tela.limpo(x));
  return hs.filter(ehCabecalhoDeFilial);
}

// Índice (sufixo dos ids) da filial pelo código ('1000'); null se não estiver na tela.
async function indiceDaFilial(t, codigo) {
  const hs = await cabecalhosDasFiliais(t);
  const i = hs.findIndex((h) => h.startsWith(String(codigo) + ' -') || h === String(codigo));
  return i < 0 ? null : i;
}

// Acordeão (innermost) da filial de índice i.
const tabFilial = (t, i) => t.p.locator('p-accordiontab').filter({ has: t.p.locator('#filial' + i) }).last();

// Expande o acordeão da filial se estiver recolhido (os campos só existem visíveis expandido).
async function expandir(t, i) {
  const campo = t.p.locator('#filial' + i);
  if (await campo.isVisible().catch(() => false)) return;
  const todos = await t.p.locator('.p-accordion-header').all();
  let n = -1;
  for (const h of todos) {
    const tx = t.tela.limpo(await h.innerText());
    if (!ehCabecalhoDeFilial(tx)) continue;
    n++;
    if (n === i) { await h.locator('a[role=tab]').first().click(); await t.tela.pronto(t.p, 500); return; }
  }
}

async function marcadoMultiplas(t, i) {
  return await t.p.locator('p-checkbox:has(#habilitarMultiplasTaxas' + i + ') .p-checkbox').first().evaluate((e) => e.classList.contains('p-checkbox-checked')).catch(() => null);
}

async function setarMultiplas(t, i, desejado) {
  const atual = await marcadoMultiplas(t, i);
  if (atual === desejado) return;
  await t.p.locator('p-checkbox:has(#habilitarMultiplasTaxas' + i + ') .p-checkbox-box').first().click();
  await t.tela.pronto(t.p, 500);
  const depois = await marcadoMultiplas(t, i);
  if (depois !== desejado) throw new Error(`checkbox "Diferentes taxas de acordo com parcelamento" não mudou para ${desejado} (está ${depois})`);
}

async function ativoFilial(t, i) {
  return await tabFilial(t, i).locator('input.mat-slide-toggle-input').first().evaluate((e) => e.checked).catch(() => null);
}

async function setarAtivo(t, i, desejado) {
  const atual = await ativoFilial(t, i);
  if (atual === desejado) return;
  await tabFilial(t, i).locator('label.mat-slide-toggle-label').first().click();
  await t.tela.pronto(t.p, 400);
  const depois = await ativoFilial(t, i);
  if (depois !== desejado) throw new Error(`toggle Ativo não mudou para ${desejado} (está ${depois})`);
}

// Linhas de FAIXA da grade (3 inputs). A linha padrão (div.linha-padrao: quantidade 999 desabilitada + taxa) NÃO é faixa e fica de fora.
const trsFaixas = (t, i) => tabFilial(t, i).locator('table tr').filter({ has: t.p.locator('input') }).filter({ hasNot: t.p.locator('.linha-padrao') });
const trPadrao = (t, i) => tabFilial(t, i).locator('table tr').filter({ has: t.p.locator('.linha-padrao') });

// Linha padrão da filial i (tela nova): { existe, quantidade:'999', bloqueado, taxa (número), taxaTexto, temLixeira, tooltip }.
// O tooltip é lido passando o mouse (real) sobre a div .linha-padrao (o input desabilitado não dispara evento); devolve o texto exato do .p-tooltip.
async function linhaPadrao(t, i, { tooltip = true } = {}) {
  const tr = trPadrao(t, i);
  if (!(await tr.count())) return { existe: false };
  const ins = tr.first().locator('input');
  const quantidade = await ins.nth(0).inputValue();
  const bloqueado = await ins.nth(0).isDisabled();
  const taxaTexto = (await ins.count()) > 1 ? await ins.nth(1).inputValue() : null;
  const taxaBloqueada = (await ins.count()) > 1 ? await ins.nth(1).isDisabled() : null;
  const taxa = taxaTexto === null ? null : parseFloat(String(taxaTexto).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
  const out = { existe: true, quantidade, bloqueado, taxa, taxaTexto, taxaBloqueada, temLixeira: (await tr.first().locator('i.ph-trash').count()) > 0, camposDeQuantidade: await tr.first().locator('.linha-padrao input').count(), tooltip: null };
  if (tooltip) {
    const div = tr.first().locator('.linha-padrao').first();
    await div.scrollIntoViewIfNeeded();
    const bx = await div.boundingBox();
    await t.p.mouse.move(Math.max(1, bx.x - 40), Math.max(1, bx.y - 40));
    await t.p.mouse.move(bx.x + 60, bx.y + bx.height / 2, { steps: 8 });
    await t.tela.esperar(t.p, 1200);
    const tts = (await t.p.locator('.p-tooltip:visible').allInnerTexts()).map((x) => t.tela.limpo(x)).filter(Boolean);
    out.tooltip = tts.length ? tts.join(' | ') : null;
    await t.p.mouse.move(1, 1);
  }
  return out;
}

// Define a Taxa da linha padrão (999). Erro se a linha não existir. taxa: número (2,5 → digita '250').
async function definirTaxaPadrao(t, i, taxa) {
  const tr = trPadrao(t, i);
  if (!(await tr.count())) throw new Error('a linha padrão (quantidade 999) não existe na grade da filial ' + i + ' (opção marcada?)');
  await t.tela.digitar(t.p, tr.first().locator('input').nth(1), t.tela.moeda(taxa));
  await t.tela.pronto(t.p, 300);
}

// Linhas da grade de faixas da filial i: [{ de, ate, taxa (número), texto }]; (as 3 caixas de cada linha: de, até, taxa).
async function linhasDeFaixas(t, i) {
  const trs = trsFaixas(t, i);
  const n = await trs.count();
  const out = [];
  for (let k = 0; k < n; k++) {
    const ins = trs.nth(k).locator('input');
    const vals = [];
    for (let j = 0; j < await ins.count(); j++) vals.push(await ins.nth(j).inputValue());
    const taxaNum = vals[2] === undefined ? null : parseFloat(String(vals[2]).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
    out.push({ de: vals[0] === '' ? null : Number(vals[0]), ate: vals[1] === '' ? null : Number(vals[1]), taxa: taxaNum, texto: t.tela.limpo(await trs.nth(k).innerText()) + ' [' + vals.join(' | ') + ']', _vals: vals });
  }
  return out;
}

// Adiciona uma linha na grade e preenche. A tela já cria a linha com a parcela inicial = 1 (e o resto em branco).
// Por campo: undefined = deixa como a tela criou; null ou '' = apaga o campo; número = digita. de/ate: inteiros; taxa: número (2,5 → digita '250').
async function adicionarFaixa(t, i, { de, ate, taxa }) {
  const { p, tela } = t;
  const tab = tabFilial(t, i);
  const antes = (await linhasDeFaixas(t, i)).length;
  await tela.botao(p, 'Adicionar', { escopo: tab });
  const linhas = trsFaixas(t, i);
  if ((await linhas.count()) <= antes) throw new Error('o botão Adicionar da grade de faixas não criou uma linha');
  const ins = linhas.nth(antes).locator('input');
  const alvo = [de, ate, taxa === undefined || taxa === '' || taxa === null ? taxa : tela.moeda(taxa)];
  for (let j = 0; j < 3; j++) {
    if (alvo[j] === undefined) continue;
    if (alvo[j] === null || alvo[j] === '') { await ins.nth(j).click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.keyboard.press('Tab'); await tela.esperar(p, 300); continue; }
    await tela.digitar(p, ins.nth(j), alvo[j]);
  }
  await tela.pronto(p, 300);
}

// Remove (lixeira) a linha cuja faixa é de–ate. Erro se não achar.
async function removerFaixa(t, i, { de, ate }) {
  const ls = await linhasDeFaixas(t, i);
  const k = ls.findIndex((l) => l.de === Number(de) && l.ate === Number(ate));
  if (k < 0) throw new Error(`faixa ${de}–${ate} não está na grade (tem: ${ls.map((l) => l.de + '–' + l.ate).join(', ') || 'nenhuma'})`);
  const trs = trsFaixas(t, i);
  await trs.nth(k).locator('i.ph-trash').click();
  await t.tela.pronto(t.p, 400);
}

// Mensagens de validação visíveis na tela (texto de erro junto aos campos), além dos toasts.
async function mensagensDeCampo(t) {
  const sel = '.p-error:visible, .invalid-feedback:visible, .text-danger:visible, small.erro:visible, .vs-error:visible, [class*=error-message]:visible, [class*=erro]:visible';
  const xs = await t.p.locator(sel).allInnerTexts();
  return [...new Set(xs.map((x) => t.tela.limpo(x)).filter(Boolean))];
}

// Autocomplete que confere o resultado: o helper do motor aceita o texto digitado mesmo sem opção escolhida (e a tela apaga na saída do campo).
// Contas bancárias como '00000-X' não listam com o dígito: a busca usa só o número (antes do '-') e a opção é a conta inteira.
async function escolher(t, seletor, valor) {
  const { p, tela } = t;
  const v = String(valor);
  const busca = /^\d+-\w$/.test(v) ? v.split('-')[0] : v;
  await tela.autocomplete(p, p.locator(seletor), busca, v);
  await p.locator('label:visible').first().click({ position: { x: 1, y: 1 } }).catch(() => {});
  await tela.pronto(p, 300);
  const atual = await p.locator(seletor).inputValue();
  if (/^\d+$/.test(v) ? !atual : !atual.includes(v)) throw new Error(`campo ${seletor}: escolhi "${v}" mas ficou "${atual}"`);
}

// Preenche os campos da filial i (só os informados). args: { filial, conta, contaTaxa, contaReceber, taxa, multiplas, faixas, ativo }
async function preencherFilial(t, i, a) {
  const { p, tela } = t;
  await expandir(t, i);
  if (a.filial !== undefined) await escolher(t, '#filial' + i, a.filial);
  if (a.conta !== undefined) await escolher(t, '#portadorRecebimento' + i, a.conta);
  if (a.contaTaxa !== undefined) await escolher(t, '#contaContabilTaxaCartao' + i, a.contaTaxa);
  if (a.contaReceber !== undefined) await escolher(t, '#contaContabilCartao' + i, a.contaReceber);
  if (a.multiplas !== undefined) await setarMultiplas(t, i, !!a.multiplas);
  if (a.taxa !== undefined && a.taxa !== null) {
    const inp = p.locator('#taxaCartao' + i);
    if (await inp.isDisabled()) throw new Error('campo Taxa do Cartão está desabilitado (checkbox de taxas por parcelamento marcado?)');
    await tela.digitar(p, inp, tela.moeda(a.taxa));
  }
  if (a.ativo !== undefined) await setarAtivo(t, i, !!a.ativo);
  for (const f of a.faixas || []) await adicionarFaixa(t, i, f);
  if (a.taxaPadrao !== undefined && a.taxaPadrao !== null) await definirTaxaPadrao(t, i, a.taxaPadrao);
}

// Painel flutuante 'Campos obrigatórios' (app-validation-list) que a tela mostra quando falta campo; ele fica por cima do botão Salvar.
async function painelDeValidacao(t) {
  const l = t.p.locator('app-validation-list');
  if (!(await l.count())) return null;
  const tx = t.tela.limpo(await l.first().innerText().catch(() => ''));
  return tx || null;
}

// Salvar do cartão: devolve o que a tela mostrou (toasts, diálogos, painel de validação, mensagens de campo, erros de API), sem esconder nada.
// Se o painel de validação cobrir o botão Salvar, o clique é feito na parte visível do botão (com o mouse) e a via fica registrada em 'via'.
async function salvarCartao(t) {
  const { p, tela } = t;
  const desde = Date.now();
  const urlAntes = p.url();
  const painelAntes = await painelDeValidacao(t);
  let via = 'botao';
  let r;
  const btn = p.locator('button:has-text("Salvar")').first();
  const coberto = await btn.evaluate((b) => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !(e && b.contains(e)); }).catch(() => false);
  if (coberto) {
    // clica no canto superior esquerdo do botão, fora do painel (mouse real; sem force/teclado)
    const box = await btn.boundingBox();
    const ponto = await p.evaluate(({ x, y, w, h }) => { for (let dy = 3; dy < h; dy += 3) for (let dx = 3; dx < w; dx += 6) { const e = document.elementFromPoint(x + dx, y + dy); if (e && e.closest('button') && e.closest('button').innerText.trim() === 'Salvar') return { x: x + dx, y: y + dy }; } return null; }, { x: box.x, y: box.y, w: box.width, h: box.height });
    if (!ponto) { return { status: 'bloqueado_pelo_painel', mensagens: [], mensagensDeCampo: [], painelDeValidacao: painelAntes, errosApi: [], urlAntes, urlDepois: p.url(), idNaUrl: null, via: 'sem_ponto_clicavel' }; }
    via = 'mouse_na_parte_visivel (painel cobre o centro do botao)';
    await p.mouse.click(ponto.x, ponto.y);
    await tela.pronto(p, 1500);
    const d = await tela.textoDialogos(p); const tt = await tela.toasts(p);
    r = { status: tt.some((x) => /sucesso/i.test(x)) ? 'salvo' : 'desconhecido', dialogos: d, toasts: tt };
  } else {
    r = await tela.salvar(p);
  }
  const ev = await tela.evidencia(p, desde);
  const mensagens = [...new Set([...(r.toasts || []), ...(ev.toasts || []), ...(r.dialogos || [])])];
  const campos = await mensagensDeCampo(t);
  const idNaUrl = (p.url().match(/[?&]id=(\d+)/) || [])[1] || null;
  return { status: r.status, mensagens, mensagensDeCampo: campos, painelDeValidacao: (await painelDeValidacao(t)) || painelAntes, errosApi: ev.errosApi || [], urlAntes, urlDepois: p.url(), idNaUrl: idNaUrl ? Number(idNaUrl) : null, via };
}

module.exports = { ROTA, abrirForm, cabecalhosDasFiliais, indiceDaFilial, tabFilial, expandir, marcadoMultiplas, setarMultiplas, ativoFilial, setarAtivo,
  escolher, trsFaixas, trPadrao, linhaPadrao, definirTaxaPadrao, linhasDeFaixas, adicionarFaixa, removerFaixa, mensagensDeCampo, painelDeValidacao, preencherFilial, salvarCartao };
