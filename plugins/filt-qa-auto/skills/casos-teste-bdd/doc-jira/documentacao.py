"""Página local que imita a tela da tarefa no Jira (campos Casos de testes e Motivo Reprovação),
com os vídeos tocando direto da pasta do computador.

Uso: python documentacao.py NMTZ-XXXX [--nao-abrir]

- Lê do Jira (só GET) os dois campos e desenha igual ao Jira (painéis, listas, negrito).
- Onde o Jira tem um vídeo/imagem anexado, a página toca o arquivo local de Videos\\<número>.
  O que não estiver lá é baixado do Jira uma vez.
- Vídeos locais chamados "caso N.*" ou "reprovação N.*" aparecem logo abaixo do caso/reprovação N.
- Gera Documents\\Casos de teste\\<NMTZ>\\<NMTZ>.html e abre no navegador (sem servidor).
"""
import html, os, re, sys, unicodedata, urllib.parse, urllib.request, webbrowser
from datetime import datetime

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(AQUI), 'scripts'))
import tarefa as t

CASOS, REPROV = 'customfield_10050', 'customfield_10060'
CAMPOS = [(CASOS, 'Casos de testes', 'caso'), (REPROV, 'Motivo Reprovação', 'reprovacao')]
VIDEO = ('.mp4', '.webm', '.mov', '.mkv', '.m4v')
IMAGEM = ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp')
DOCS = os.path.join(os.path.expanduser('~'), 'Documents', 'Casos de teste')

PAINEL = {'info': ('#E9F2FF', '#1D7AFC', 'i'), 'note': ('#F3F0FF', '#8270DB', '✎'),
          'success': ('#DCFFF1', '#22A06B', '✓'), 'warning': ('#FFF7D6', '#D97008', '!'),
          'error': ('#FFECEB', '#E2483D', '✕'), 'custom': ('#F1F2F4', '#626F86', '•')}

CSS = """
:root{--txt:#172B4D;--sub:#626F86;--borda:#DCDFE4;--link:#0C66E4;--fundo:#fff}
*{box-sizing:border-box}
body{margin:0;background:var(--fundo);color:var(--txt);font:14px/1.714 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif}
a{color:var(--link);text-decoration:none} a:hover{text-decoration:underline}
.barra{height:56px;border-bottom:1px solid var(--borda);display:flex;align-items:center;padding:0 20px;gap:10px;
  position:sticky;top:0;background:#fff;z-index:5}
.logo{width:24px;height:24px;border-radius:4px;background:linear-gradient(135deg,#0C66E4,#1D7AFC);color:#fff;
  font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center}
.barra .nome{font-weight:600;color:var(--sub)}
.barra .atalhos{margin-left:auto;display:flex;gap:6px}
.barra .atalhos a{padding:4px 10px;border-radius:3px;background:#F1F2F4;color:var(--txt);font-weight:500;font-size:13px}
.barra .atalhos a:hover{background:#DCDFE4;text-decoration:none}
.pagina{max-width:1280px;margin:0 auto;padding:20px 32px 80px;display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:40px}
.trilha{font-size:14px;color:var(--sub);margin-bottom:8px}
h1{font-size:24px;line-height:28px;font-weight:500;margin:0 0 24px;letter-spacing:-.01em}
.campo{margin:0 0 28px;scroll-margin-top:72px}
.rotulo{font-size:14px;font-weight:600;margin:0 0 8px;display:flex;align-items:center;gap:8px}
.rotulo .qtd{font-weight:500;font-size:12px;background:#F1F2F4;border-radius:8px;padding:0 6px;color:var(--sub)}
.vazio{color:var(--sub);font-style:italic}
.adf p{margin:0 0 8px} .adf p:empty{display:none}
.adf ul,.adf ol{margin:4px 0 12px;padding-left:24px} .adf li{margin:2px 0} .adf li p{margin:0}
.painel{display:flex;gap:8px;border-radius:3px;padding:8px 12px 8px 10px;margin:12px 0 6px}
.painel .ic{flex:0 0 16px;height:16px;border-radius:50%;color:#fff;font-size:10px;font-weight:700;display:flex;
  align-items:center;justify-content:center;margin-top:4px}
.painel .ct{flex:1;min-width:0} .painel .ct p{margin:0}
.midia{margin:8px 0 16px;max-width:760px}
.midia video,.midia img{display:block;max-width:100%;border-radius:3px;border:1px solid var(--borda);background:#000}
.midia img{background:#fff;cursor:zoom-in}
.midia .nome{font-size:12px;color:var(--sub);margin-top:4px;display:flex;gap:10px}
.falta{display:flex;align-items:center;gap:10px;border:1px dashed #B3B9C4;border-radius:3px;padding:10px 12px;
  color:var(--sub);font-size:13px;max-width:760px;margin:8px 0 16px}
code{font-family:SFMono-Medium,Consolas,monospace;font-size:12px;background:#F1F2F4;border-radius:3px;padding:2px 4px}
pre{background:#F7F8F9;padding:8px 12px;border-radius:3px;overflow:auto}
table{border-collapse:collapse;margin:8px 0 12px} td,th{border:1px solid var(--borda);padding:6px 10px;vertical-align:top}
th{background:#F7F8F9}
hr{border:0;border-top:2px solid #DCDFE4;margin:16px 0}
.lado .caixa{border:1px solid var(--borda);border-radius:3px}
.lado .titulo{padding:10px 12px;border-bottom:1px solid var(--borda);font-weight:600}
.lado dl{margin:0;padding:8px 12px;display:grid;grid-template-columns:110px 1fr;row-gap:10px;font-size:14px}
.lado dt{color:var(--sub);font-weight:600;font-size:12px;padding-top:2px}
.lado dd{margin:0}
.loz{display:inline-block;font-size:11px;font-weight:700;text-transform:uppercase;border-radius:3px;padding:0 4px;
  background:#DFE1E6;color:#44546F}
.loz.and{background:#CCE0FF;color:#0055CC} .loz.ok{background:#BAF3DB;color:#216E4E}
.lado .nota{font-size:12px;color:var(--sub);margin-top:10px;line-height:1.5}
.zoom{position:fixed;inset:0;background:rgba(9,30,66,.8);display:none;align-items:center;justify-content:center;z-index:9;cursor:zoom-out}
.zoom img{max-width:95vw;max-height:95vh;border-radius:3px}
@media (max-width:980px){.pagina{grid-template-columns:1fr;padding:16px}.lado{order:-1}}
"""


def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s or '') if unicodedata.category(c) != 'Mn').lower()


def texto(n):
    if isinstance(n, list):
        return ''.join(texto(x) for x in n)
    if not isinstance(n, dict):
        return ''
    return n.get('text', '') if n.get('type') == 'text' else texto(n.get('content') or [])


def url_arquivo(caminho):
    return 'file:///' + urllib.parse.quote(caminho.replace('\\', '/'), safe='/:')


def bloco_midia(caminho, nome, jira=''):
    if not caminho or not os.path.exists(caminho):
        link = f' · <a href="{html.escape(jira)}" target="_blank">abrir no Jira</a>' if jira else ''
        return f'<div class="falta">▣ {html.escape(nome or "Mídia colada no Jira")} — não está na pasta local{link}</div>'
    u = url_arquivo(caminho)
    mb = os.path.getsize(caminho) / 1048576
    ext = os.path.splitext(caminho)[1].lower()
    if ext in VIDEO:
        corpo = f'<video controls preload="metadata" src="{u}"></video>'
    elif ext in IMAGEM:
        corpo = f'<img loading="lazy" src="{u}" alt="{html.escape(nome)}">'
    else:
        corpo = f'<a href="{u}">{html.escape(nome)}</a>'
    extra = f'<a href="{html.escape(jira)}" target="_blank">ver no Jira</a>' if jira else ''
    return (f'<div class="midia">{corpo}<div class="nome"><span>{html.escape(nome)} · {mb:.1f} MB</span>'
            f'<a href="{u}" target="_blank">abrir</a>{extra}</div></div>')


class Render:
    """ADF -> HTML com a aparência do Jira; mídias viram players dos arquivos locais."""

    def __init__(self, resolver, extras, tipo):
        self.resolver, self.extras, self.tipo = resolver, extras, tipo
        self.usados = set()

    def item_do_bloco(self, n):
        """Número do caso/reprovação que um parágrafo abre (para encaixar os vídeos locais)."""
        s = texto(n).strip()
        if self.tipo == 'caso':
            m = re.match(r'^Caso de Teste\s+(\d+)', s, re.I)
        else:
            m = re.match(r'^(\d{1,3})\s*[-–—]\s*\d{2}/\d{2}/\d{4}', s)
        return int(m.group(1)) if m else None

    def doc(self, adf):
        blocos = (adf or {}).get('content') or []
        saida, atual = [], None
        for b in blocos:
            num = self.item_do_bloco(b) if b.get('type') in ('panel', 'paragraph') else None
            if num is not None:
                saida.append(self.pendentes(atual))
                atual = num
            saida.append(self.no(b))
        saida.append(self.pendentes(atual))
        return ''.join(saida)

    def pendentes(self, num):
        if num is None:
            return ''
        return ''.join(bloco_midia(c, os.path.basename(c)) for c in self.extras.get(num, [])
                       if c not in self.usados)

    def no(self, n):
        if isinstance(n, list):
            return ''.join(self.no(x) for x in n)
        tp, c = n.get('type'), n.get('content') or []
        if tp == 'text':
            s = html.escape(n.get('text', ''))
            for m in n.get('marks') or []:
                k, a = m.get('type'), m.get('attrs') or {}
                if k == 'strong': s = f'<strong>{s}</strong>'
                elif k == 'em': s = f'<em>{s}</em>'
                elif k == 'code': s = f'<code>{s}</code>'
                elif k == 'strike': s = f'<s>{s}</s>'
                elif k == 'underline': s = f'<u>{s}</u>'
                elif k == 'textColor': s = f'<span style="color:{html.escape(a.get("color", ""))}">{s}</span>'
                elif k == 'link': s = f'<a href="{html.escape(a.get("href", ""))}" target="_blank">{s}</a>'
            return s
        if tp == 'paragraph': return f'<p>{self.no(c)}</p>'
        if tp == 'bulletList': return f'<ul>{self.no(c)}</ul>'
        if tp == 'orderedList': return f'<ol>{self.no(c)}</ol>'
        if tp == 'listItem': return f'<li>{self.no(c)}</li>'
        if tp == 'hardBreak': return '<br>'
        if tp == 'rule': return '<hr>'
        if tp == 'heading':
            nv = min(6, max(1, (n.get('attrs') or {}).get('level', 3)))
            return f'<h{nv}>{self.no(c)}</h{nv}>'
        if tp == 'panel':
            fundo, cor, ic = PAINEL.get((n.get('attrs') or {}).get('panelType', 'info'), PAINEL['info'])
            return (f'<div class="painel" style="background:{fundo}"><span class="ic" style="background:{cor}">{ic}</span>'
                    f'<div class="ct">{self.no(c)}</div></div>')
        if tp in ('mediaSingle', 'mediaGroup'): return self.no(c)
        if tp in ('media', 'mediaInline'):
            caminho, nome, jira = self.resolver(n.get('attrs') or {})
            if caminho:
                self.usados.add(caminho)
            return bloco_midia(caminho, nome, jira)
        if tp == 'codeBlock': return f'<pre><code>{self.no(c)}</code></pre>'
        if tp == 'blockquote': return f'<blockquote>{self.no(c)}</blockquote>'
        if tp == 'table': return f'<table>{self.no(c)}</table>'
        if tp == 'tableRow': return f'<tr>{self.no(c)}</tr>'
        if tp == 'tableHeader': return f'<th>{self.no(c)}</th>'
        if tp == 'tableCell': return f'<td>{self.no(c)}</td>'
        if tp in ('mention', 'emoji', 'status'): return html.escape((n.get('attrs') or {}).get('text', ''))
        if tp in ('inlineCard', 'blockCard'):
            u = html.escape((n.get('attrs') or {}).get('url', ''))
            return f'<a href="{u}" target="_blank">{u}</a>'
        if tp in ('expand', 'nestedExpand'):
            return f'<details open><summary>{html.escape((n.get("attrs") or {}).get("title") or "")}</summary>{self.no(c)}</details>'
        return self.no(c)


def preparar_resolver(anexos, pasta):
    def resolver(attrs):
        mid, alt = attrs.get('id', ''), attrs.get('alt') or ''
        anexo = next((a for a in anexos if mid and mid in a['filename']), None) \
            or next((a for a in anexos if alt and a['filename'] == alt), None)
        if not anexo:
            local = os.path.join(pasta, alt) if alt else ''
            return (local if local and os.path.exists(local) else ''), alt, ''
        nome = alt or re.sub(r'\s*\([0-9a-f-]{36}\)', '', anexo['filename'])
        nome = re.sub(r'[<>:"|?*\\/]', '_', nome)
        destino = os.path.join(pasta, nome)
        jira = f'{t.BASE}/secure/attachment/{anexo["id"]}/{urllib.parse.quote(anexo["filename"])}'
        if not os.path.exists(destino):
            print(f'  baixando do Jira: {nome} ({anexo["size"] / 1048576:.1f} MB)')
            try:
                req = urllib.request.Request(anexo['content'], headers={'Authorization': t.auth()})
                with urllib.request.urlopen(req, timeout=600) as r, open(destino + '.parcial', 'wb') as f:
                    while True:
                        b = r.read(1 << 20)
                        if not b:
                            break
                        f.write(b)
                os.replace(destino + '.parcial', destino)
            except Exception as e:
                print(f'  não consegui baixar {nome}: {e}')
                return '', nome, jira
        return destino, nome, jira
    return resolver


def videos_por_nome(pasta, prefixo):
    achados = {}
    if os.path.isdir(pasta):
        for nome in sorted(os.listdir(pasta)):
            if not nome.lower().endswith(VIDEO + IMAGEM):
                continue
            m = re.match(prefixo + r'\s*(\d+)\b', sem_acento(nome))
            if m:
                achados.setdefault(int(m.group(1)), []).append(os.path.join(pasta, nome))
    return achados


def contar(adf, tipo):
    s = texto(adf or {})
    if tipo == 'caso':
        return len(re.findall(r'Caso de Teste\s+\d+', s, re.I)) if adf else 0
    return sum(1 for b in (adf or {}).get('content') or []
               if re.match(r'^\d{1,3}\s*[-–—]\s*\d{2}/\d{2}/\d{4}', texto(b).strip()))


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    chave = args[0].strip().upper()
    if re.fullmatch(r'\d+', chave):
        chave = 'NMTZ-' + chave
    numero = chave.split('-')[-1]
    pasta_videos = os.path.join(os.path.expanduser('~'), 'Videos', numero)
    pasta_saida = os.path.join(DOCS, chave)
    os.makedirs(pasta_videos, exist_ok=True)
    os.makedirs(pasta_saida, exist_ok=True)

    print(f'  lendo {chave} no Jira...')
    campos = ','.join(c for c, _, _ in CAMPOS)
    d = t.get(f'/rest/api/3/issue/{chave}?fields=summary,status,issuetype,assignee,reporter,attachment,{campos}')
    f = d['fields']
    resolver = preparar_resolver(f.get('attachment') or [], pasta_videos)

    secoes, atalhos = [], []
    for campo, rotulo, tipo in CAMPOS:
        adf = f.get(campo)
        r = Render(resolver, videos_por_nome(pasta_videos, tipo), tipo)
        corpo = r.doc(adf) if adf else '<p class="vazio">Nenhum</p>'
        qtd = contar(adf, tipo)
        ancora = 'casos' if tipo == 'caso' else 'reprovacoes'
        secoes.append(f'<section class="campo" id="{ancora}"><h2 class="rotulo">{rotulo}'
                      f'<span class="qtd">{qtd}</span></h2><div class="adf">{corpo}</div></section>')
        atalhos.append(f'<a href="#{ancora}">{rotulo} ({qtd})</a>')

    st = f['status']['name']
    cat = (f['status'].get('statusCategory') or {}).get('key', '')
    cls = 'ok' if cat == 'done' else 'and' if cat == 'indeterminate' else ''
    pessoa = lambda p: html.escape((p or {}).get('displayName') or 'Não atribuído')
    url = f'{t.BASE}/browse/{chave}'
    pagina = f"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{chave} - {html.escape(f['summary'].strip())}</title>
<style>{CSS}</style></head><body>
<div class="barra"><span class="logo">J</span><span class="nome">Jira</span>
<div class="atalhos">{''.join(atalhos)}</div></div>
<div class="pagina"><main>
<div class="trilha">Projetos / NMTZ / <a href="{url}" target="_blank">{chave}</a></div>
<h1>{html.escape(f['summary'].strip())}</h1>
{''.join(secoes)}
</main><aside class="lado"><div class="caixa"><div class="titulo">Detalhes</div><dl>
<dt>Status</dt><dd><span class="loz {cls}">{html.escape(st)}</span></dd>
<dt>Tipo</dt><dd>{html.escape(f['issuetype']['name'])}</dd>
<dt>Responsável</dt><dd>{pessoa(f.get('assignee'))}</dd>
<dt>Relator</dt><dd>{pessoa(f.get('reporter'))}</dd>
<dt>Vídeos</dt><dd><a href="{url_arquivo(pasta_videos)}" target="_blank">Videos\\{numero}</a></dd>
</dl></div><div class="nota">Cópia local gerada em {datetime.now():%d/%m/%Y %H:%M}.
<a href="{url}" target="_blank">Abrir a tarefa no Jira</a>.</div></aside></div>
<div class="zoom" id="zoom"><img alt=""></div>
<script>
document.addEventListener('click',function(e){{var z=document.getElementById('zoom');
if(e.target.matches('.midia img')){{z.querySelector('img').src=e.target.src;z.style.display='flex';}}
else if(e.target.closest('#zoom')){{z.style.display='none';}}}});
</script></body></html>"""
    destino = os.path.join(pasta_saida, f'{chave}.html')
    with open(destino, 'w', encoding='utf8') as fh:
        fh.write(pagina)
    print(f'  página: {destino}')
    if '--nao-abrir' not in args:
        webbrowser.open(url_arquivo(destino))


if __name__ == '__main__':
    main()
