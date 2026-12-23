// Nome real (tabela USUARIO do ERP, achado pelo CPF) de cada usuário do config.json. Só leitura. O CPF nunca sai deste processo.
// uso: FILT_QA_BANCO=CLIENTE_x node nomes-usuarios.js   →  "@@{ "usuario-1": "USER IA 3", ... }"
process.env.FILT_QA_TAREFA = process.env.FILT_QA_TAREFA || 'NMTZ-0';
const fs = require('fs'), os = require('os'), path = require('path');
const banco = require('../motor/lib/banco');
const us = JSON.parse(fs.readFileSync(path.join(process.env.FILT_QA_HOME || path.join(os.homedir(), '.claude', 'filt-qa'), 'config.json'), 'utf8')).erp.usuarios;
(async () => {
  const out = {};
  for (const [nome, u] of Object.entries(us)) {
    const cpf = String(u.cpf || '').replace(/\D/g, ''); if (!cpf) continue;
    const r = await banco.linha("select NOME from USUARIO where replace(replace(CPF, '.', ''), '-', '') = ? limit 1", [cpf]);
    if (r && r.NOME) out[nome] = r.NOME;
  }
  console.log('@@' + JSON.stringify(out)); await banco.fechar();
})().catch(async (e) => { console.log('@@{}'); await banco.fechar().catch(() => {}); });
