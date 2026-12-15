// Controle de usuários do ERP entre demandas/sessões.
//   node usuarios.js reservar NMTZ-XXXX   → reserva 2 usuários (principal + secundário) para a demanda; falha se não houver livres
//   node usuarios.js status               → quem está usando o quê e quem está livre
//   node usuarios.js liberar NMTZ-XXXX    → devolve os usuários da demanda (fazer ao terminar a validação)
//   node usuarios.js preparar NMTZ-XXXX --url <URL> --base "<empresa>"  → reserva + testa login + libera pela tela com o dono (Passo 0b)
//   node usuarios.js tipo NMTZ-XXXX secundario Normal --url <URL> --base "<empresa>"  → troca o tipo para um teste (padrão é Administrador)
//   node usuarios.js importar --senha "SENHA" <cpf> ...  → cadastra CPFs novos no config.json
//   node usuarios.js liberar --todos      → limpa tudo (só se tiver certeza de que não há outra sessão rodando)
const u = require('../motor/lib/usuarios');
const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === 'reservar') {
    if (!arg) throw new Error('uso: usuarios.js reservar NMTZ-XXXX');
    const e = u.reservar(arg);
    console.log(`${e.jaTinha ? 'JÁ RESERVADO' : 'RESERVADO'} para ${arg.toUpperCase()}: principal = ${e.principal} | secundário = ${e.secundario}`);
  } else if (cmd === 'liberar') {
    if (!arg) throw new Error('uso: usuarios.js liberar NMTZ-XXXX | --todos');
    console.log(u.liberar(arg) ? `liberado(s): ${arg}` : `nada reservado para ${arg}`);
  } else if (cmd === 'preparar') {
    // preparar NMTZ-XXXX --url <URL do AT> --base "<empresa>" [--demanda NMTZ-YYYY] → reserva, testa login e libera pela tela com o dono
    const a = process.argv.slice(3); const op = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
    require('./lib/liberar_usuarios').preparar({ tarefa: arg, url: op('--url'), base: op('--base'), demanda: op('--demanda') })
      .then((r) => { console.log(r.linhas.join('\n')); console.log(r.ok ? 'PRONTO: os 2 usuários da demanda entram na base.' : 'ATENÇÃO: usuário da demanda ainda não entra — avisar a pessoa com as linhas acima.'); process.exit(r.ok ? 0 : 3); })
      .catch((e) => { console.error(e.message); process.exit(e.semUsuario ? 2 : 1); });
    return;
  } else if (cmd === 'tipo') {
    // tipo NMTZ-XXXX <principal|secundario> <Administrador|Normal> --url <URL> --base "<empresa>" → troca o tipo pela tela (com o dono)
    const a = process.argv.slice(3); const op = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
    require('./lib/liberar_usuarios').alterarTipo({ tarefa: arg, papel: a[1], tipo: a[2], url: op('--url'), base: op('--base'), demanda: op('--demanda') })
      .then((l) => { console.log(l); process.exit(0); }).catch((e) => { console.error(e.message); process.exit(1); });
    return;
  } else if (cmd === 'importar') {
    // importar --senha "SENHA" CPF CPF ...  → cadastra no config.json (usuario-N); não duplica CPF já cadastrado; entra no sorteio sozinho
    const a = process.argv.slice(3); const i = a.indexOf('--senha');
    if (i < 0 || !a[i + 1]) throw new Error('uso: usuarios.js importar --senha "SENHA" <cpf> <cpf> ...');
    const senha = a[i + 1]; const cpfs = a.filter((_, k) => k !== i && k !== i + 1).map((c) => c.replace(/\D/g, '')).filter(Boolean);
    const fs = require('fs'), path = require('path'), os = require('os');
    const arq = path.join(process.env.FILT_QA_HOME || path.join(os.homedir(), '.claude', 'filt-qa'), 'config.json');
    const cfg = JSON.parse(fs.readFileSync(arq, 'utf8'));
    const us = cfg.erp.usuarios; const ja = new Set(Object.values(us).map((x) => String(x.cpf).replace(/\D/g, '')));
    let n = 0; const novos = [];
    for (const c of cpfs) {
      if (ja.has(c)) { console.log(`já cadastrado, ignorado: ***${c.slice(-4)}`); continue; }
      do { n++; } while (us['usuario-' + n]);
      us['usuario-' + n] = { cpf: c, senha, uso: 'pool de validações (reservado por demanda)' }; ja.add(c); novos.push('usuario-' + n);
    }
    if (novos.length) { fs.copyFileSync(arq, arq + '.bak-importar'); fs.writeFileSync(arq, JSON.stringify(cfg, null, 2), 'utf8'); }
    console.log(`cadastrados: ${novos.join(', ') || 'nenhum'} | conjunto agora: ${u.pool().length} usuários (${Math.floor(u.pool().length / 2)} demandas ao mesmo tempo)`);
  } else if (cmd === 'status' || !cmd) {
    const s = u.status();
    console.log(`Usuários no conjunto: ${s.usuarios} | livres: ${s.livres.join(', ') || 'nenhum'} | reserva expira sem sinal em ${s.expiraMin} min`);
    for (const [t, e] of Object.entries(s.tarefas)) console.log(`  ${t}: principal=${e.principal}, secundário=${e.secundario} (desde ${e.desde}, último sinal ${e.ultimoSinal})`);
    if (!Object.keys(s.tarefas).length) console.log('  nenhuma demanda com usuários reservados');
  } else throw new Error('comando desconhecido: ' + cmd);
} catch (e) { console.error(e.message); process.exit(e.semUsuario ? 2 : 1); }
