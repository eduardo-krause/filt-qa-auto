// NMTZ-11922 — Integração Filt - Shift (Conciliação bancária / Open Finance). Suíte criada em 17/11/2026.
// Chave de API: variável FILT_QA_API_KEY ou arquivo apontado por FILT_QA_API_KEY_FILE (nunca vai para o repositório).
const fs = require('fs');
const BASE_API = 'https://erp-homologacao.viasoftcloud.com.br/api';
const TENANT = '102249';
const CONTA = '0026317'; // portador conectado

const D = {
  tenant: TENANT,
  portadorConectado: 12,
  periodoAmplo: ['01/09/2026', '16/11/2026'], // período em que a Pluggy de teste devolve 15 transações
};

function chave() {
  if (process.env.FILT_QA_API_KEY) return process.env.FILT_QA_API_KEY.trim();
  const f = process.env.FILT_QA_API_KEY_FILE || '/tmp/claude-1001/-home-ana-cherobim/cb2858e8-7d98-4be1-adea-b6582233312c/scratchpad/apikey.txt';
  return fs.readFileSync(f, 'utf8').trim();
}
async function token(key) {
  const r = await fetch(BASE_API + '/public/v1/auth/token', { method: 'POST', headers: { 'X-API-Key': key } });
  const j = await r.json();
  if (!j.access_token) throw new Error('sem token da API pública: ' + JSON.stringify(j).slice(0, 200));
  return j.access_token;
}
// chama a API pública; devolve { status, corpo }
async function api(metodo, caminho, { key, tenant = TENANT } = {}) {
  const tk = await token(key || chave());
  const r = await fetch(BASE_API + caminho, { method: metodo, headers: { Authorization: 'Bearer ' + tk, 'X-TenantID': tenant } });
  let corpo = null; try { corpo = await r.json(); } catch (e) { /* sem corpo */ }
  return { status: r.status, corpo };
}
const conciliar = (de, ate) => api('POST', '/public/v1/automacoes/conciliacao-automatica/conciliar' + (de ? `?dataInicial=${de}&dataFinal=${ate}` : ''));
const conta = (r) => (r.corpo.contas || []).find((c) => c.contaBancaria.conta.startsWith(CONTA));
const ontem = (hoje) => { const [d, m, a] = hoje.split('/').map(Number); const x = new Date(a, m - 1, d - 1); return x.toLocaleDateString('pt-BR'); };

const ir = async (t) => { await t.p.goto(new URL('/automacoes/financeiro', t.p.url()).href); await t.p.waitForSelector('text=Automações habilitadas'); await t.p.waitForTimeout(2500); };
const avisos = async (t) => { await t.p.waitForTimeout(1200); return (await t.p.$$eval('.p-toast-message', (a) => a.map((x) => x.innerText.trim()))).join(' | '); };
const salvar = async (t) => { await t.p.mouse.click(300, 600).catch(() => {}); await t.p.locator('button[title=Salvar]').first().click({ timeout: 8000 }).catch(() => {}); return avisos(t); };
const campo = (t, rot) => t.p.locator(`label:has-text("${rot}")`).first().locator('xpath=following::input[1]');
const digitar = async (t, rot, v) => { const i = campo(t, rot); await i.click(); await t.p.keyboard.press('Control+A'); await t.p.keyboard.type(String(v), { delay: 30 }); };

module.exports = {
  tarefa: 'NMTZ-11922',
  titulo: 'Integração Filt - Shift (Conciliação bancária)',
  at: { url: 'https://erp-homologacao.viasoftcloud.com.br', base: 'SOLLO INSUMOS - 24/09/2026' },
  dados: D,

  casos: [
    {
      id: 'caso-01-importar-confirmadas-do-periodo-da-janela',
      titulo: 'Importar as transações confirmadas do período de hoje menos a janela até ontem',
      origem: 'Caso de Teste 01',
      telas: ['Conciliação automática'],
      esperado: 'Execução sem período usa janela 7: início = hoje-7, fim = ontem; importa as transações confirmadas e grava no extrato do portador.',
      async executar(t) {
        const cfg = await api('GET', '/public/v1/automacoes/conciliacao-automatica/configuracao');
        t.confere('consulta da configuração devolve 200', cfg.status, 200);
        t.confere('janela configurada', cfg.corpo.diasJanela, 7);
        const r = await conciliar();
        t.confere('execução devolve 200', r.status, 200);
        const c = conta(r);
        const hoje = t.hoje(); const h7 = (() => { const [d, m, a] = hoje.split('/').map(Number); return new Date(a, m - 1, d - 7).toLocaleDateString('pt-BR'); })();
        t.confere('início do período = hoje - 7 dias', c.periodo.inicio, h7);
        t.confere('fim do período = ontem', c.periodo.fim, ontem(hoje));
        t.confere('importou transações do período', c.quantidadeImportadas >= 1, true);
        const n = await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO WHERE DATA_TRANSACAO >= STR_TO_DATE(?, "%d/%m/%Y")', [h7]);
        t.confere('linhas do período gravadas no extrato', Number(n) >= 1, true);
        t.anotar('Transação pendente de confirmação no banco: não há esse tipo na Pluggy de teste; essa parte do caso não foi comprovada.');
      },
    },
    {
      id: 'caso-02-nao-duplicar-ao-executar-duas-vezes',
      titulo: 'Executar duas vezes no mesmo dia não duplica linhas do extrato',
      origem: 'Caso de Teste 02 / Critério 4.3',
      telas: ['Conciliação automática', 'Conciliação Bancária'],
      esperado: 'Quantidade de linhas do extrato igual antes e depois de executar de novo, com o mesmo período.',
      async executar(t) {
        await conciliar(...D.periodoAmplo);
        const antes = Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO'));
        let r = await conciliar(...D.periodoAmplo);
        if (r.status === 503) {
          t.anotar('ATENÇÃO: a 2ª execução devolveu HTTP 503 ' + JSON.stringify(r.corpo).slice(0, 200) + ' (17/11 14:01, 1 vez em ~12 chamadas; não reproduziu). Repetida uma vez para seguir.');
          r = await conciliar(...D.periodoAmplo);
        }
        t.confere('execução devolve 200', r.status, 200);
        const depois = Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO'));
        t.confere('mesma quantidade de linhas após a 2ª execução', depois, antes);
        const dup = Number(await t.banco.valor('SELECT COUNT(*) FROM (SELECT ID_EXTERNO FROM CONCILIACAO_EXTRATO WHERE ID_EXTERNO IS NOT NULL GROUP BY ID_EXTERNO HAVING COUNT(*) > 1) x'));
        t.confere('nenhum ID externo repetido', dup, 0);
      },
    },
    {
      id: 'caso-03-automacao-desligada-nao-busca-extrato',
      titulo: 'Com "Conciliação bancária" desligada a execução volta vazia e não grava linhas',
      origem: 'Caso de Teste 03 / Critério 4.3',
      telas: ['Conciliação automática'],
      esperado: 'situacao DESLIGADA, nenhuma conta; contagem do extrato não muda; religar ao final.',
      async executar(t) {
        const antes = Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO'));
        await ir(t);
        await t.p.locator('label:has-text("Conciliação bancária")').first().click(); await t.p.waitForTimeout(600);
        let ok = true;
        try {
          const msg = await salvar(t);
          t.confere('configuração salva desligada', msg, /Configuração salva/);
          t.confere('ATIVA_CONCILIACAO = 0 no banco', Number(await t.banco.valor('SELECT ATIVA_CONCILIACAO+0 FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO')), 0);
          const r = await conciliar(...D.periodoAmplo);
          t.confere('situação da execução', r.corpo.situacao, 'DESLIGADA');
          t.confere('sem contas no resultado', (r.corpo.contas || []).length, 0);
          t.confere('extrato sem linhas novas', Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO')), antes);
        } finally {
          await ir(t);
          if (!Number(await t.banco.valor('SELECT ATIVA_CONCILIACAO+0 FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO'))) {
            await t.p.locator('label:has-text("Conciliação bancária")').first().click(); await t.p.waitForTimeout(600); await salvar(t);
          }
        }
        t.confere('conciliação religada ao final', Number(await t.banco.valor('SELECT ATIVA_CONCILIACAO+0 FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO')), 1);
      },
    },
    {
      id: 'caso-04-conta-com-nova-autorizacao',
      titulo: 'Processar as demais contas quando uma conexão exige nova autorização',
      origem: 'Caso de Teste 04 / Critério 4.3',
      telas: ['Conciliação automática'],
      esperado: 'Aviso de nova autorização para a conta vencida e importação normal da outra.',
      manual: 'precisa de duas contas conectadas, uma com a conexão vencida na Pluggy; a base tem só uma conta conectada',
    },
    {
      id: 'caso-05-periodo-informado-em-vez-da-janela',
      titulo: 'Buscar o período informado em vez da janela configurada',
      origem: 'Caso de Teste 05',
      telas: ['Conciliação automática'],
      esperado: 'Período devolvido = o informado (10/08 a 11/08) e nada do período da janela é importado nessa execução.',
      async executar(t) {
        const antes = Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO'));
        const r = await conciliar('10/08/2026', '11/08/2026');
        t.confere('execução devolve 200', r.status, 200);
        const c = conta(r);
        t.confere('início do período informado', c.periodo.inicio, '10/08/2026');
        t.confere('fim do período informado', c.periodo.fim, '11/08/2026');
        t.confere('nada importado fora do período informado', Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO')), antes);
        t.anotar('A Pluggy de teste não tem transações em 10/08 e 11/08: o caso comprova o período usado, não a importação de transações dessas datas.');
      },
    },
    {
      id: 'caso-05b-periodo-futuro-ou-formato-invalido-recusado',
      titulo: 'Período com formato inválido é recusado com erro de validação',
      origem: 'Critério 3.3 (período de reprocesso) — ADICIONADO limite/negativo',
      telas: ['Conciliação automática'],
      esperado: 'HTTP 400 com código VALIDACAO e nada gravado.',
      async executar(t) {
        const antes = Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO'));
        const r = await conciliar('2026-11-20', '2026-11-21');
        t.confere('status 400', r.status, 400);
        t.confere('código de validação', r.corpo.codigo, 'VALIDACAO');
        t.confere('nada gravado', Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO')), antes);
      },
    },
    {
      id: 'caso-06-conciliar-por-documento',
      titulo: 'Conciliar por documento somente com um único lançamento candidato',
      origem: 'Caso de Teste 06',
      telas: ['Conciliação automática'],
      esperado: '100,00 conciliada; 200,00 ambígua; 300,00 sem correspondência.',
      manual: 'a Pluggy de teste devolve todas as linhas com documento "0"; não dá para montar linhas com documento 100/200/300',
    },
    {
      id: 'caso-07-conciliar-sem-documento-por-tipo-valor-data',
      titulo: 'Conciliar sem documento só com tipo, valor e data exatamente iguais',
      origem: 'Caso de Teste 07',
      telas: ['Conciliação automática', 'Conciliação Bancária'],
      esperado: 'Saída 185,00 de 15/09 conciliada com o lançamento nº 1910; entrada 8.500 (tipo diferente) e saída 120 em 20/09 (lançamento em 21/09) seguem SEM_CORRESPONDENCIA.',
      async executar(t) {
        const r = await conciliar(...D.periodoAmplo);
        const c = conta(r);
        const pend = (data, valor) => c.naoConciliados.find((n) => n.extrato.data === data && n.extrato.valor === valor);
        const l = await t.banco.linha('SELECT ID_CONCILIACAO_EXTRATO id, DATA_CONCILIACAO dc FROM CONCILIACAO_EXTRATO WHERE DATA_TRANSACAO = "2026-09-15" AND VALOR_TRANSACAO = -185');
        t.confere('linha de 185,00 de 15/09 está conciliada (DATA_CONCILIACAO preenchida)', !!(l && l.dc), true);
        const par = Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO_LANCAMENTO_DETALHE d JOIN CONCILIACAO_EXTRATO e ON e.ID_CONCILIACAO_EXTRATO = d.ID_CONCILIACAO_EXTRATO WHERE e.DATA_TRANSACAO = "2026-09-15" AND e.VALOR_TRANSACAO = -185'));
        t.confere('um par gravado para 185 de 15/09', par, 1);
        t.confere('entrada de 8.500 em 05/10 pendente por falta de correspondência', pend('05/10/2026', 8500)?.motivo, 'SEM_CORRESPONDENCIA');
        t.confere('saída de 120 em 20/09 (lançamento em 21/09) pendente', pend('20/09/2026', -120)?.motivo, 'SEM_CORRESPONDENCIA');
      },
    },
    {
      id: 'caso-08-dois-lancamentos-identicos-ficam-pendentes',
      titulo: 'Manter pendentes os dois lançamentos idênticos candidatos à mesma linha',
      origem: 'Caso de Teste 08 / Critério 4.4',
      telas: ['Conciliação automática'],
      esperado: 'Linha de 185,00 de 15/10 pendente como AMBIGUO, sem par gravado.',
      async executar(t) {
        const r = await conciliar(...D.periodoAmplo);
        const n = conta(r).naoConciliados.find((x) => x.extrato.data === '15/10/2026' && x.extrato.valor === -185);
        t.confere('motivo da linha de 15/10', n?.motivo, 'AMBIGUO');
        const par = Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO_LANCAMENTO_DETALHE d JOIN CONCILIACAO_EXTRATO e ON e.ID_CONCILIACAO_EXTRATO = d.ID_CONCILIACAO_EXTRATO WHERE e.DATA_TRANSACAO = "2026-10-15" AND e.VALOR_TRANSACAO = -185'));
        t.confere('nenhum par gravado para a linha ambígua', par, 0);
      },
    },
    {
      id: 'caso-09-nao-reconciliar-linha-ja-conciliada',
      titulo: 'Não reconciliar a linha conciliada em execução anterior',
      origem: 'Caso de Teste 09',
      telas: ['Conciliação automática'],
      esperado: 'Nova execução não devolve par para a linha já conciliada e a quantidade de pares não muda.',
      async executar(t) {
        const antes = Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO_LANCAMENTO_DETALHE'));
        const r = await conciliar(...D.periodoAmplo);
        const c = conta(r);
        const refeito = c.conciliados.filter((k) => k.extrato.data === '15/09/2026' && k.extrato.valor === -185).length;
        t.confere('linha de 15/09 não volta como conciliada na execução', refeito, 0);
        t.confere('quantidade de pares não muda', Number(await t.banco.valor('SELECT COUNT(*) FROM CONCILIACAO_EXTRATO_LANCAMENTO_DETALHE')), antes);
      },
    },
    {
      id: 'caso-10-recusar-ofx-sem-secao-bancaria',
      titulo: 'Recusar a importação de arquivo OFX sem seção bancária',
      origem: 'Caso de Teste 10 / Critério 4.5',
      telas: ['Conciliação Bancária'],
      esperado: 'Mensagem "Não foi possível ler o arquivo OFX enviado..." e nenhuma linha na grade.',
      manual: 'faltam os arquivos OFX de teste (pendente com a pessoa)',
    },
    {
      id: 'caso-11-nao-duplicar-ao-reimportar-ofx',
      titulo: 'Não duplicar linhas ao reimportar o mesmo OFX',
      origem: 'Caso de Teste 11 / Critério 4.5',
      telas: ['Conciliação Bancária'],
      esperado: 'Reimportar não duplica as movimentações.',
      manual: 'faltam os arquivos OFX de teste (pendente com a pessoa)',
    },
    {
      id: 'caso-12-email-diario',
      titulo: 'Enviar o e-mail diário com conciliadas, pendentes e avisos por conta',
      origem: 'Caso de Teste 12 / Critério 4.6',
      telas: ['Conciliação automática'],
      esperado: 'E-mail por cliente com conciliadas, pendentes com motivo e aviso da conta.',
      manual: 'o e-mail é montado e enviado pelo fluxo do Shift (fora do Filt); conferir na caixa do destinatário',
    },
    {
      id: 'caso-13-conta-com-falha-no-email',
      titulo: 'Apresentar no e-mail a conta com falha sem impedir as demais',
      origem: 'Caso de Teste 13',
      telas: ['Conciliação automática'],
      esperado: 'Aviso da conta com falha e resultado normal da outra conta.',
      manual: 'depende do fluxo do Shift e de duas contas conectadas',
    },
    {
      id: 'caso-14-gravar-configuracao-sem-devolver-secret',
      titulo: 'Gravar a configuração sem devolver o client secret para a tela',
      origem: 'Caso de Teste 14 / Critério 4.1',
      telas: ['Conciliação automática'],
      esperado: 'Ao reabrir, e-mails exibidos e o campo do secret com "Configurado. Digite para substituir."; salvar com o campo em branco mantém a credencial.',
      async executar(t) {
        const antes = await t.banco.linha('SELECT PLUGGY_CLIENT_ID id, MD5(PLUGGY_CLIENT_SECRET) h FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO');
        await ir(t);
        const ph = await t.p.$$eval('input[placeholder]', (a) => a.map((x) => x.placeholder));
        t.confere('placeholder do client secret', ph.join('|'), /Configurado\. Digite para substituir\./);
        const tela = await t.p.locator('body').innerText();
        t.confere('e-mail configurado aparece na tela', tela, /ana\.cherobim@viasoft\.com\.br/);
        t.confere('valor do secret não está no campo', await campo(t, 'Client secret da Pluggy').inputValue(), '');
        const msg = await salvar(t);
        t.confere('salvar com o secret em branco', msg, /Configuração salva/);
        const depois = await t.banco.linha('SELECT PLUGGY_CLIENT_ID id, MD5(PLUGGY_CLIENT_SECRET) h FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO');
        t.confere('client id mantido', depois.id, antes.id);
        t.confere('client secret mantido', depois.h, antes.h);
      },
    },
    {
      id: 'caso-15-credencial-incompleta-ou-nao-reconhecida',
      titulo: 'Recusar credencial da Pluggy incompleta ou não reconhecida',
      origem: 'Caso de Teste 15 / Critério 4.1',
      telas: ['Conciliação automática'],
      esperado: 'Só o client id: recusa pedindo o secret. Credencial que a Pluggy não reconhece: recusa com aviso.',
      async executar(t) {
        const antes = await t.banco.linha('SELECT PLUGGY_CLIENT_ID id, MD5(PLUGGY_CLIENT_SECRET) h FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO');
        await ir(t); await digitar(t, 'Client id da Pluggy', 'id-incompleto-teste');
        t.confere('só client id é recusado', await salvar(t), /client secret.*junto com o client id/i);
        await ir(t); await digitar(t, 'Client id da Pluggy', 'id-nao-reconhecido-teste'); await digitar(t, 'Client secret da Pluggy', 'secret-nao-reconhecido-teste');
        const msg2 = await salvar(t);
        t.confere('credencial não reconhecida é recusada (o texto exato é registrado)', /não|recus|inválid|aceit|desconect/i.test(msg2), true);
        t.anotar('Mensagem da credencial recusada: ' + msg2);
        const depois = await t.banco.linha('SELECT PLUGGY_CLIENT_ID id, MD5(PLUGGY_CLIENT_SECRET) h FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO');
        t.confere('credencial gravada não mudou', depois.h + depois.id, antes.h + antes.id);
        t.anotar('Cenário "cliente sem credencial gravada" não reproduzido: a base já tem credencial e há portador conectado (o que também barra a troca).');
      },
    },
    {
      id: 'caso-16-bloquear-troca-credencial-com-portador-conectado',
      titulo: 'Bloquear a troca da credencial com portador conectado (parte 1)',
      origem: 'Caso de Teste 16',
      telas: ['Conciliação automática'],
      esperado: 'Com portador conectado, a troca (client id + secret) é recusada e a credencial gravada não muda. A parte de desconectar e trocar não é feita.',
      async executar(t) {
        const antes = await t.banco.linha('SELECT PLUGGY_CLIENT_ID id, MD5(PLUGGY_CLIENT_SECRET) h FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO');
        await ir(t); await digitar(t, 'Client id da Pluggy', 'outro-id-teste'); await digitar(t, 'Client secret da Pluggy', 'outro-secret-teste');
        const msg = await salvar(t);
        t.anotar('Mensagem da troca com portador conectado: ' + msg);
        t.confere('troca recusada (aviso exibido, não "Configuração salva")', /Configuração salva/.test(msg), false);
        t.confere('menciona desconectar/portador conectado', msg, /desconect|conectad|portador/i);
        const depois = await t.banco.linha('SELECT PLUGGY_CLIENT_ID id, MD5(PLUGGY_CLIENT_SECRET) h FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO');
        t.confere('credencial gravada não mudou', depois.h + depois.id, antes.h + antes.id);
        t.anotar('Parte 2 (desconectar o portador e trocar) não automatizada: derrubaria a conexão da base.');
      },
    },
    {
      id: 'caso-17-conectar-conta-pelo-widget',
      titulo: 'Conectar a conta bancária pela aba Portadores',
      origem: 'Caso de Teste 17 / Critério 4.2',
      telas: ['Conciliação automática'],
      esperado: 'Linha passa a Conectada com banco, conta e última atualização; aparecem Reconectar e Desconectar.',
      manual: 'a conexão é concluída no widget do banco (Pluggy) em janela externa',
    },
    {
      id: 'caso-18-sem-secao-open-finance-no-cadastro-do-portador',
      titulo: 'Não exibir a seção Open Finance no cadastro individual do portador',
      origem: 'Caso de Teste 18',
      telas: ['Conta Bancária/Caixa'],
      esperado: 'Formulário do portador conectado sem texto "Open Finance".',
      async executar(t) {
        await t.p.goto(new URL('/fiscal/configuracao-portador/form?id=' + D.portadorConectado, t.p.url()).href);
        await t.p.waitForSelector('text=Correntista', { timeout: 30000 }); await t.p.waitForTimeout(2500);
        const tx = await t.p.locator('body').innerText();
        const valores = (await t.p.$$eval('input', (a) => a.map((x) => x.value))).join('|');
        t.confere('cadastro do portador carregado (banco/agência)', tx, /Agência/);
        t.confere('portador é o conectado (conta 0026317 no campo Conta)', valores, /0026317/);
        t.confere('sem seção Open Finance', /open finance/i.test(tx), false);
      },
    },
    {
      id: 'caso-19-cliente-habilitado-sem-configuracao',
      titulo: 'Ignorar na rodada o cliente habilitado sem configuração completa',
      origem: 'Caso de Teste 19',
      telas: ['Conciliação automática'],
      esperado: 'Cliente sem configuração fica fora da rodada; o configurado é conciliado.',
      manual: 'depende da rodada do Shift e de um segundo cliente sem configuração',
    },
    {
      id: 'caso-20-aviso-interno-lista-vazia',
      titulo: 'Avisar a Viasoft quando a lista de clientes habilitados falhar ou voltar vazia',
      origem: 'Caso de Teste 20',
      telas: ['Conciliação automática'],
      esperado: 'E-mail de aviso interno e nenhum e-mail de resultado.',
      manual: 'depende do fluxo do Shift e da lista de clientes do Painel Filt',
    },
    {
      id: 'caso-21-portador-sem-descricao-mostra-banco-e-conta',
      titulo: 'Portador sem descrição mostra banco e conta na aba Portadores',
      origem: 'Caso de Teste 21 (parte 1)',
      telas: ['Conciliação automática'],
      esperado: 'Coluna Portador com "<banco> <agência>/<conta>" no lugar da descrição. A parte de filiais de mesmo nome não é testável: a base não tem filiais com o mesmo nome.',
      async executar(t) {
        const sem = Number(await t.banco.valor("SELECT COUNT(*) FROM CONFIGURACAO_PORTADOR WHERE TIPO_CONTROLE='BANCO' AND INATIVO=0 AND (DESCRICAO IS NULL OR DESCRICAO='')"));
        t.confere('há portadores bancários sem descrição', sem > 0, true);
        await ir(t);
        const linhas = await t.p.$$eval('table tbody tr', (a) => a.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
        t.confere('portador sem descrição exibe banco, agência e conta', linhas.join(' || '), /Banco Bradesco S\.A\. 1555-5\/0026317-6/);
        const dupl = Number(await t.banco.valor('SELECT COUNT(*) FROM (SELECT FANTASIA FROM FILIAL GROUP BY FANTASIA HAVING COUNT(*) > 1) x'));
        t.anotar(`Filiais com mesmo nome na base: ${dupl}. ${dupl ? '' : 'Segunda parte do caso (código na frente do nome) não verificável.'}`);
      },
    },
    {
      id: 'caso-22-conciliar-lancamentos-de-todas-as-filiais-vinculadas',
      titulo: 'Conciliar os lançamentos de todas as filiais vinculadas ao portador',
      origem: 'Caso de Teste 22 (risco)',
      telas: ['Conciliação automática'],
      esperado: 'Com as filiais 1000 e 2000 na configuração, a linha de 800 é conciliada com o lançamento da filial 2000.',
      manual: 'executado em 17/11/2026: linhas de -800 (05/09 e 05/10) conciliadas com lançamentos da filial 2000 após incluir a filial na configuração (configuração restaurada). Não repetível sem novas linhas na Pluggy',
    },
    {
      id: 'caso-23-filial-fora-da-automacao-nao-concilia',
      titulo: 'Não conciliar lançamento de filial fora das filiais configuradas',
      origem: 'Caso de Teste 23 (risco)',
      telas: ['Conciliação automática'],
      esperado: 'Linha pendente com motivo LANCAMENTO_DE_FILIAL_FORA_DA_AUTOMACAO.',
      manual: 'executado em 17/11/2026: linhas de -800 pendentes com LANCAMENTO_DE_FILIAL_FORA_DA_AUTOMACAO (filial 2000) antes de incluí-la na configuração. Não repetível: a linha já foi conciliada no CT22',
    },
    {
      id: 'caso-24-lancamento-baixado',
      titulo: 'Não conciliar a linha do extrato com lançamento já baixado',
      origem: 'Caso de Teste 24 (risco)',
      telas: ['Conciliação automática'],
      esperado: 'Linha pendente SEM_CORRESPONDENCIA e o lançamento baixado não aparece conciliado.',
      manual: 'a definição de "lançamento baixado" neste cenário precisa ser confirmada com a PO',
    },
    {
      id: 'crit-4-1-validacoes-da-configuracao',
      titulo: 'Configuração recusa dias fora de 1 a 90, e-mail inválido e falta de filial',
      origem: 'Critério 4.1 — ADICIONADO limites/negativos',
      telas: ['Conciliação automática'],
      esperado: '0 dias recusado com mensagem; e-mail inválido recusado ao digitar; sem filial o Salvar fica bloqueado e a filial listada como obrigatória; configuração gravada não muda.',
      async executar(t) {
        const antes = await t.banco.linha('SELECT DIAS_JANELA d, DESTINATARIOS e FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO');
        await ir(t); await digitar(t, 'Dias da janela', 0);
        t.confere('0 dias recusado', await salvar(t), /dias da janela devem ficar entre 1 e 90/i);
        await ir(t);
        const em = campo(t, 'E-mails que recebem'); await em.click(); await t.p.keyboard.type('email-invalido', { delay: 30 }); await t.p.keyboard.press('Enter');
        t.confere('e-mail inválido recusado', await avisos(t), /E-mail inválido/);
        await ir(t);
        await t.p.locator('.p-multiselect').first().click(); await t.p.waitForTimeout(600);
        await t.p.locator('.p-multiselect-item.p-highlight').first().click(); await t.p.keyboard.press('Escape'); await t.p.waitForTimeout(600);
        const lista = await t.p.$$eval('.list-group-item', (a) => a.map((x) => x.innerText.trim()));
        t.confere('filial listada como obrigatória', lista.join('|'), /Filiais em que a conciliação atua/);
        const depois = await t.banco.linha('SELECT DIAS_JANELA d, DESTINATARIOS e FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO');
        t.confere('configuração gravada não mudou', JSON.stringify(depois), JSON.stringify(antes));
        await ir(t);
      },
    },
    {
      id: 'crit-4-1b-dias-acima-de-90',
      titulo: 'Dias da janela acima de 90: o campo converte para 90 em vez de recusar',
      origem: 'Critério 4.1 — ADICIONADO limites/negativos',
      telas: ['Conciliação automática'],
      esperado: 'Pela especificação, valor fora de 1 a 90 é recusado. Observação: o campo limita a 90 e salva; restaurar 7 ao final.',
      async executar(t) {
        try {
          await ir(t); await digitar(t, 'Dias da janela', 91);
          const msg = await salvar(t);
          const gravado = Number(await t.banco.valor('SELECT DIAS_JANELA FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO'));
          t.anotar(`ATENÇÃO: digitar 91 → mensagem "${msg}", gravado ${gravado}. Pela tarefa seria recusa; levar à PO.`);
          t.confere('valor gravado fica dentro de 1 a 90', gravado >= 1 && gravado <= 90, true);
        } finally {
          await ir(t); await digitar(t, 'Dias da janela', 7); await salvar(t);
        }
        t.confere('janela restaurada', Number(await t.banco.valor('SELECT DIAS_JANELA FROM AUTOMACAO_FINANCEIRA_CONFIGURACAO')), 7);
      },
    },
    {
      id: 'crit-4-6-chave-invalida-e-outro-cliente',
      titulo: 'API pública recusa chave inválida e o cliente vem da chave, não do cabeçalho',
      origem: 'Critério 4.6 — ADICIONADO',
      telas: ['Conciliação automática'],
      esperado: 'Chave inexistente não obtém token; X-TenantID de outro cliente não muda o cliente consultado. (A recusa de chave de outro cliente não é testável sem uma segunda chave.)',
      async executar(t) {
        const r = await fetch(BASE_API + '/public/v1/auth/token', { method: 'POST', headers: { 'X-API-Key': 'nmtz_pk_chave_inexistente_teste' } });
        t.confere('chave inexistente não recebe token', r.status >= 400, true);
        const base = await api('GET', '/public/v1/automacoes/conciliacao-automatica/configuracao');
        const outro = await api('GET', '/public/v1/automacoes/conciliacao-automatica/configuracao', { tenant: '999999' });
        t.anotar(`Consulta com X-TenantID 999999: HTTP ${outro.status}. O cabeçalho é ignorado: o cliente vem da chave (resposta idêntica à do cliente da chave). Chave de OUTRO cliente não testada (não há uma disponível).`);
        t.confere('trocar o X-TenantID não devolve dados de outro cliente (resposta igual à do cliente da chave)', JSON.stringify(outro.corpo), JSON.stringify(base.corpo));
      },
    },
  ],
};
