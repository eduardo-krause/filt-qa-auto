// Utilitário de várias telas: registra avisos que somem sozinhos (toast, diálogo, texto de erro) e as respostas 4xx/5xx da API
// enquanto uma ação roda. Uso: const o = await observar(p); ...agir...; const { avisos, api } = await o.parar();
//   avisos: textos distintos vistos (toast / diálogo / alerta), api: ["400 GET /fiscal/x?y {corpo}"]
const limpo = (s) => String(s || '').replace(/\s+/g, ' ').trim();

async function observar(p, { filtroApi = /\/api\// } = {}) {
  const api = [];
  const onResp = async (r) => {
    if (!filtroApi.test(r.url())) return;
    const st = r.status();
    if (st < 400) return;
    let c = ''; try { c = limpo(await r.text()).slice(0, 400); } catch (e) {}
    api.push(`${st} ${r.request().method()} ${r.url().split('/api/')[1] || r.url()} ${c}`);
  };
  p.on('response', onResp);
  await p.evaluate(() => {
    window.__avisos = window.__avisos || [];
    if (window.__avisosTimer) clearInterval(window.__avisosTimer);
    window.__avisos.length = 0;
    window.__avisosTimer = setInterval(() => {
      document.querySelectorAll('.p-toast-message, .p-dialog, [role=alertdialog], [role=alert], .p-message').forEach((el) => {
        const tx = (el.innerText || '').replace(/\s+/g, ' ').trim();
        if (tx && !window.__avisos.some((a) => a.t === tx)) window.__avisos.push({ t: tx, c: el.className.toString().split(' ').filter((x) => /toast|dialog|alert|message/.test(x)).slice(0, 2).join('.') });
      });
    }, 100);
  });
  return {
    async parar() {
      p.off('response', onResp);
      const avisos = await p.evaluate(() => { clearInterval(window.__avisosTimer); return window.__avisos.slice(); }).catch(() => []);
      return { avisos: avisos.map((a) => `[${a.c}] ${a.t}`), api };
    },
  };
}

module.exports = { observar, limpo };
