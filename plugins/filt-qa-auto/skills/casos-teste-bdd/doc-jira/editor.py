"""Editor local do campo Casos de testes, no estilo do campo do Jira, com vídeos da pasta do computador.

Uso: python editor.py NMTZ-XXXX [--do-jira | --md casos.md] [--so-preparar]

- 1ª vez (ou --do-jira): carrega o campo Casos de testes do Jira (só GET).
  O conteúdo anterior fica em casos.html.bak.
- Edita como o Jira: negrito, itálico, listas, títulos, painéis e vídeo/imagem em qualquer ponto
  (arrastar, colar ou botão). Salva sozinho e no Ctrl+S.
- O texto fica em Documents\\Casos de teste\\<NMTZ>\\casos.html; os vídeos em Videos\\<número>.
- --so-preparar: só cria o casos.html a partir do Jira, sem abrir o editor.
"""
import html, http.server, json, os, re, shutil, socket, sys, threading, urllib.parse, urllib.request, webbrowser, zipfile
from datetime import datetime

AQUI = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(os.path.expanduser('~'), 'Documents', 'Casos de teste')
VIDEO = ('.mp4', '.webm', '.mov', '.mkv', '.m4v')
# Pacote portátil: casos.html ao lado deste arquivo (zip descompactado em outra máquina)
PORTATIL = os.path.exists(os.path.join(AQUI, 'casos.html')) and os.path.exists(os.path.join(AQUI, 'tarefa.txt'))
TIPOS = {'.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/mp4',
         '.mkv': 'video/x-matroska', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
         '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp'}
PROIBIDOS = re.compile(r'[<>:"|?*\x00-\x1f\\/]')


def seguro(nome):
    nome = urllib.parse.unquote(nome or '').replace('\\', '/').split('/')[-1]
    return PROIBIDOS.sub('_', nome).strip(' .')


def figura(nome):
    src = 'videos/' + urllib.parse.quote(nome)
    ext = os.path.splitext(nome)[1].lower()
    if ext in VIDEO:
        m = f'<video controls preload="metadata" src="{src}"></video>'
    else:
        m = f'<img src="{src}" alt="">'
    return (f'<figure class="midia" contenteditable="false" data-arquivo="{html.escape(nome)}">{m}'
            f'<figcaption>{html.escape(nome)}</figcaption><button class="tirar" title="Remover">✕</button></figure>')


def do_jira(chave, pasta_videos):
    sys.path.insert(0, AQUI)
    import documentacao as doc  # Render (ADF -> HTML) e acesso ao Jira
    t = doc.t
    d = t.get(f'/rest/api/3/issue/{chave}?fields=summary,attachment,{doc.CASOS}')
    f = d['fields']
    resolver = doc.preparar_resolver(f.get('attachment') or [], pasta_videos)

    def midia_local(caminho, nome, jira=''):
        if caminho and os.path.exists(caminho):
            return figura(os.path.basename(caminho))
        return f'<p><em>[mídia só no Jira: {doc.html.escape(nome or "imagem colada")}]</em></p>'
    doc.bloco_midia = midia_local
    r = doc.Render(resolver, doc.videos_por_nome(pasta_videos, 'caso'), 'caso')
    corpo = r.doc(f.get(doc.CASOS)) if f.get(doc.CASOS) else '<p></p>'
    return f['summary'].strip(), corpo


PAGINA = r"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>@@CHAVE@@ - Casos de testes</title>
<style>
:root{--txt:#172B4D;--sub:#626F86;--borda:#DCDFE4;--link:#0C66E4}
*{box-sizing:border-box}
body{margin:0;background:#fff;color:var(--txt);font:14px/1.714 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif}
.topo{max-width:1120px;margin:0 auto;padding:20px 32px 0}
.trilha{color:var(--sub)} .trilha a{color:var(--link);text-decoration:none}
h1{font-size:24px;line-height:28px;font-weight:500;margin:6px 0 20px}
.rotulo{font-weight:600;margin:0 0 6px;display:flex;align-items:center;gap:10px}
.estado{font-weight:400;font-size:12px;color:var(--sub)}
.caixa{max-width:1120px;margin:0 auto 80px;padding:0 32px}
.moldura{border:1px solid var(--borda);border-radius:3px}
.moldura:focus-within{border-color:#388BFF;box-shadow:0 0 0 1px #388BFF}
.ferr{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--borda);display:flex;flex-wrap:wrap;
  gap:2px;padding:4px 6px;border-radius:3px 3px 0 0}
.ferr button,.ferr select{border:0;background:none;color:#44546F;font:inherit;font-size:13px;height:32px;min-width:32px;
  padding:0 8px;border-radius:3px;cursor:pointer}
.ferr button:hover,.ferr select:hover{background:#F1F2F4}
.ferr .sep{width:1px;background:var(--borda);margin:6px 4px}
.ferr .dir{margin-left:auto}
#ed{min-height:60vh;padding:12px 16px 40px;outline:none}
#ed p{margin:0 0 8px} #ed ul,#ed ol{margin:4px 0 12px;padding-left:24px} #ed li{margin:2px 0} #ed li p{margin:0}
#ed h2{font-size:20px;font-weight:500;margin:18px 0 8px} #ed h3{font-size:16px;font-weight:600;margin:14px 0 6px}
.painel{display:flex;gap:8px;border-radius:3px;padding:8px 12px 8px 10px;margin:12px 0 6px}
.painel .ic{flex:0 0 16px;height:16px;border-radius:50%;color:#fff;font-size:10px;font-weight:700;display:flex;
  align-items:center;justify-content:center;margin-top:4px;user-select:none}
.painel .ct{flex:1;min-width:0} .painel .ct p{margin:0}
figure.midia{position:relative;margin:8px 0 16px;max-width:760px}
figure.midia video,figure.midia img{display:block;max-width:100%;border:1px solid var(--borda);border-radius:3px;background:#000}
figure.midia img{background:#fff}
figure.midia figcaption{font-size:12px;color:var(--sub);margin-top:4px}
figure.midia .tirar{position:absolute;top:6px;right:6px;border:0;border-radius:3px;background:rgba(9,30,66,.7);color:#fff;
  width:26px;height:26px;cursor:pointer;display:none}
figure.midia:hover .tirar{display:block}
.solta{outline:2px dashed #388BFF;outline-offset:-4px}
.portatil #btJira{display:none}
.portatil .ferr #btMidia{margin-right:auto}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#172B4D;color:#fff;padding:8px 14px;
  border-radius:3px;font-size:13px;display:none;z-index:9}
</style></head><body class="@@MODO@@">
<div class="topo"><div class="trilha">Projetos / NMTZ / <a href="@@URL@@" target="_blank">@@CHAVE@@</a></div>
<h1>@@RESUMO@@</h1>
<div class="rotulo">Casos de testes <span class="estado" id="estado">salvo</span></div></div>
<div class="caixa"><div class="moldura">
<div class="ferr">
 <select id="estilo" title="Estilo do texto"><option value="p">Texto normal</option><option value="h2">Título</option><option value="h3">Subtítulo</option></select>
 <span class="sep"></span>
 <button data-cmd="bold" title="Negrito (Ctrl+B)"><b>B</b></button>
 <button data-cmd="italic" title="Itálico (Ctrl+I)"><i>I</i></button>
 <button data-cmd="underline" title="Sublinhado (Ctrl+U)"><u>U</u></button>
 <button data-cmd="strikeThrough" title="Tachado"><s>S</s></button>
 <span class="sep"></span>
 <button data-cmd="insertUnorderedList" title="Lista com marcadores">• Lista</button>
 <button data-cmd="insertOrderedList" title="Lista numerada">1. Lista</button>
 <span class="sep"></span>
 <button data-painel="info" title="Painel azul (informação)" style="color:#1D7AFC">■ Info</button>
 <button data-painel="success" title="Painel verde" style="color:#22A06B">■ Sucesso</button>
 <button data-painel="warning" title="Painel amarelo" style="color:#D97008">■ Aviso</button>
 <button data-painel="error" title="Painel vermelho" style="color:#E2483D">■ Erro</button>
 <span class="sep"></span>
 <button id="btMidia" title="Inserir vídeo ou imagem onde está o cursor">▶ Vídeo/imagem</button>
 <button data-cmd="undo" title="Desfazer (Ctrl+Z)">↶</button>
 <button data-cmd="redo" title="Refazer (Ctrl+Y)">↷</button>
 <button class="dir" id="btPacote" title="Gera o .zip para subir no Jira (abre em qualquer máquina com Python)">⇩ Gerar pacote</button>
 <button id="btJira" title="Substitui o texto pelo campo atual do Jira (guarda backup)">⟳ Recarregar do Jira</button>
 <button id="btSalvar" title="Salvar (Ctrl+S)">Salvar</button>
</div>
<div id="ed" contenteditable="true" spellcheck="true">@@CORPO@@</div>
</div></div>
<input type="file" id="arq" accept="video/*,image/*" multiple hidden>
<div class="toast" id="toast"></div>
<script>
var ed = document.getElementById('ed'), estado = document.getElementById('estado'), sujo = false, timer = null, faixa = null;
var PAINEL = {info:['#E9F2FF','#1D7AFC','i'],success:['#DCFFF1','#22A06B','✓'],warning:['#FFF7D6','#D97008','!'],error:['#FFECEB','#E2483D','✕']};
document.execCommand('defaultParagraphSeparator', false, 'p');
ed.querySelectorAll('.painel .ic').forEach(function(x){x.contentEditable='false';});
ed.querySelectorAll('figure.midia').forEach(function(x){x.contentEditable='false';});

function toast(t){var e=document.getElementById('toast');e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(function(){e.style.display='none';},2500);}
function marcar(){sujo=true;estado.textContent='alterações não salvas';clearTimeout(timer);timer=setTimeout(salvar,1500);}
function salvar(){
  if(!sujo) return Promise.resolve();
  estado.textContent='salvando…';
  return fetch('api/salvar',{method:'POST',body:ed.innerHTML}).then(function(r){
    if(!r.ok) throw new Error(r.status);
    sujo=false;estado.textContent='salvo às '+new Date().toLocaleTimeString().slice(0,5);
  }).catch(function(e){estado.textContent='NÃO SALVOU ('+e.message+') — a janela preta está aberta?';});
}
ed.addEventListener('input', marcar);
ed.addEventListener('keyup', guardar); ed.addEventListener('mouseup', guardar);
function guardar(){var s=getSelection();if(s.rangeCount&&ed.contains(s.anchorNode)) faixa=s.getRangeAt(0).cloneRange();}
function voltar(){ed.focus();if(faixa){var s=getSelection();s.removeAllRanges();s.addRange(faixa);}}

document.querySelectorAll('[data-cmd]').forEach(function(b){
  b.addEventListener('mousedown',function(e){e.preventDefault();});
  b.addEventListener('click',function(){document.execCommand(b.dataset.cmd,false,null);marcar();});
});
document.getElementById('estilo').addEventListener('change',function(e){voltar();document.execCommand('formatBlock',false,e.target.value);e.target.value='p';marcar();});

function blocoAtual(){var s=getSelection();if(!s.rangeCount) return null;var n=s.anchorNode;
  while(n&&n.parentNode!==ed){n=n.parentNode;} return n;}
document.querySelectorAll('[data-painel]').forEach(function(b){
  b.addEventListener('mousedown',function(e){e.preventDefault();});
  b.addEventListener('click',function(){
    var c=PAINEL[b.dataset.painel], bloco=blocoAtual();
    var dentro=bloco&&bloco.classList&&bloco.classList.contains('painel');
    if(dentro){ // troca a cor do painel em que o cursor está
      bloco.style.background=c[0];var ic=bloco.querySelector('.ic');ic.style.background=c[1];ic.textContent=c[2];marcar();return;}
    var p=document.createElement('div');p.className='painel';p.style.background=c[0];
    p.innerHTML='<span class="ic" contenteditable="false" style="background:'+c[1]+'">'+c[2]+'</span><div class="ct"><p><b>'+
      (bloco&&bloco.textContent.trim()?bloco.innerHTML.replace(/<\/?b>|<\/?strong>/g,''):'Título')+'</b></p></div>';
    var depois=document.createElement('p');depois.innerHTML='<br>';
    if(bloco&&bloco.parentNode===ed&&bloco.tagName==='P'){ed.replaceChild(p,bloco);}
    else if(bloco&&bloco.parentNode===ed){bloco.after(p);} else ed.appendChild(p);
    p.after(depois);marcar();
  });
});

function nomeArq(f){var n=f.name&&f.name!=='image.png'?f.name:('imagem '+new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')+'.png');return n;}
function enviar(arquivos, onde){
  var lista=Array.prototype.filter.call(arquivos,function(f){return /^(video|image)\//.test(f.type);});
  if(!lista.length){toast('Só vídeo ou imagem.');return;}
  lista.reduce(function(p,f){return p.then(function(){
    toast('Enviando '+nomeArq(f)+'…');
    return fetch('api/midia?nome='+encodeURIComponent(nomeArq(f)),{method:'POST',body:f}).then(function(r){return r.json();})
      .then(function(d){if(d.erro) throw new Error(d.erro);inserir(d.html,onde);onde=null;toast('Inserido: '+d.nome);});
  });},Promise.resolve()).catch(function(e){toast('Falhou: '+e.message);});
}
function inserir(html,onde){
  var tmp=document.createElement('div');tmp.innerHTML=html;var fig=tmp.firstChild;
  var depois=document.createElement('p');depois.innerHTML='<br>';
  var r=onde||faixa;
  var alvo=null;
  if(r&&ed.contains(r.startContainer)){var n=r.startContainer;while(n&&n.parentNode!==ed&&!(n.parentNode&&n.parentNode.classList&&n.parentNode.classList.contains('ct'))){n=n.parentNode;}alvo=n;}
  if(alvo&&alvo!==ed){alvo.after(fig);}else{ed.appendChild(fig);}
  fig.after(depois);var s=getSelection();var nr=document.createRange();nr.setStart(depois,0);s.removeAllRanges();s.addRange(nr);faixa=nr;
  marcar();
}
document.getElementById('btMidia').addEventListener('mousedown',function(e){e.preventDefault();guardar();});
document.getElementById('btMidia').addEventListener('click',function(){document.getElementById('arq').click();});
document.getElementById('arq').addEventListener('change',function(e){enviar(e.target.files,faixa);e.target.value='';});
ed.addEventListener('paste',function(e){var fs=e.clipboardData&&e.clipboardData.files;
  if(fs&&fs.length){e.preventDefault();guardar();enviar(fs,faixa);return;}
  var txt=e.clipboardData.getData('text/plain');if(txt&&!e.clipboardData.getData('text/html')){return;}
  var h=e.clipboardData.getData('text/html');if(h){e.preventDefault();
    var d=document.createElement('div');d.innerHTML=h;d.querySelectorAll('script,style,meta,link').forEach(function(x){x.remove();});
    d.querySelectorAll('*').forEach(function(x){x.removeAttribute('style');x.removeAttribute('class');});
    document.execCommand('insertHTML',false,d.innerHTML);}
});
ed.addEventListener('dragover',function(e){if(e.dataTransfer.types.indexOf('Files')>=0){e.preventDefault();ed.classList.add('solta');}});
ed.addEventListener('dragleave',function(){ed.classList.remove('solta');});
ed.addEventListener('drop',function(e){if(!e.dataTransfer.files.length) return;e.preventDefault();ed.classList.remove('solta');
  var r=document.caretRangeFromPoint?document.caretRangeFromPoint(e.clientX,e.clientY):null;enviar(e.dataTransfer.files,r);});
ed.addEventListener('click',function(e){if(e.target.classList.contains('tirar')){e.preventDefault();
  if(confirm('Remover esta mídia do texto? (o arquivo continua na pasta)')){e.target.closest('figure').remove();marcar();}}});
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();sujo=true;salvar();}});
document.getElementById('btSalvar').addEventListener('click',function(){sujo=true;salvar();});
document.getElementById('btJira').addEventListener('click',function(){
  if(!confirm('Substituir o texto pelo campo Casos de testes atual do Jira?\nO texto de agora fica guardado em casos.html.bak.')) return;
  salvar().then(function(){return fetch('api/jira',{method:'POST'});}).then(function(r){return r.json();})
    .then(function(d){if(d.erro) throw new Error(d.erro);ed.innerHTML=d.html;sujo=false;estado.textContent='recarregado do Jira';})
    .catch(function(e){toast('Falhou: '+e.message);});
});
document.getElementById('btPacote').addEventListener('click',function(){
  sujo=true;salvar().then(function(){toast('Gerando pacote…');return fetch('api/pacote',{method:'POST'});})
    .then(function(r){return r.json();}).then(function(d){if(d.erro) throw new Error(d.erro);
      alert(['Pacote gerado:', d.caminho, '', d.midias+' mídia(s), '+d.mb+' MB.', 'É só anexar esse .zip na tarefa.'].join(String.fromCharCode(10)));})
    .catch(function(e){toast('Falhou: '+e.message);});
});
window.addEventListener('beforeunload',function(e){if(sujo){salvar();e.preventDefault();e.returnValue='';}});
</script></body></html>"""


class Estado:
    chave = numero = resumo = url = ''
    pasta = videos = arquivo = ''


def gravar_conteudo(corpo):
    if os.path.exists(Estado.arquivo):
        shutil.copy2(Estado.arquivo, Estado.arquivo + '.bak')
    tmp = Estado.arquivo + '.novo'
    with open(tmp, 'w', encoding='utf8') as f:
        f.write(corpo)
    os.replace(tmp, Estado.arquivo)


def carregar_do_jira():
    resumo, corpo = do_jira(Estado.chave, Estado.videos)
    Estado.resumo = resumo
    gravar_conteudo(corpo)
    return corpo


BAT_PACOTE = r"""@echo off
chcp 65001 >nul
title Casos de teste @@CHAVE@@
cd /d "%~dp0"
echo.
echo  Casos de testes @@CHAVE@@ - deixe esta janela aberta enquanto usa a pagina.
echo.
where py >nul 2>nul && (py editor.py & goto fim)
where python >nul 2>nul && (python editor.py & goto fim)
echo  Python nao encontrado. Para so ver os casos, abra o arquivo
echo  "@@CHAVE@@ - ver sem Python.html" desta pasta.
:fim
pause
"""

LEIA = """Casos de testes @@CHAVE@@

1. Descompacte o .zip numa pasta (não abra direto de dentro do zip).
2. Dois cliques em "Abrir casos @@CHAVE@@.bat" (precisa de Python): abre o campo
   para ver e editar, com os vídeos. Deixe a janela preta aberta enquanto usa.
3. Sem Python: abra "@@CHAVE@@ - ver sem Python.html" (só leitura, vídeos tocam igual).

Os vídeos e imagens ficam na pasta "videos".
"""


def midias_usadas(corpo):
    nomes = re.findall(r'src="videos/([^"]+)"', corpo)
    return list(dict.fromkeys(urllib.parse.unquote(n) for n in nomes))


def pagina_leitura(corpo):
    """Versão só leitura (abre por duplo clique, sem Python)."""
    pag = (PAGINA.replace('@@CHAVE@@', html.escape(Estado.chave)).replace('@@URL@@', html.escape(Estado.url))
           .replace('@@RESUMO@@', html.escape(Estado.resumo)).replace('@@MODO@@', 'leitura').replace('@@CORPO@@', corpo))
    pag = pag.replace('<div id="ed" contenteditable="true"', '<div id="ed" contenteditable="false"')
    pag = re.sub(r'<div class="ferr">.*?</div>\n<div id="ed"', '<div id="ed"', pag, flags=re.S)
    pag = re.sub(r'<script>.*?</script>', '', pag, flags=re.S)
    pag = pag.replace('</style>', '.tirar{display:none!important}.moldura{border:0}#ed{padding:0}</style>')
    return pag.replace('<span class="estado" id="estado">salvo</span>', '')


def gerar_pacote():
    corpo = open(Estado.arquivo, encoding='utf8').read()
    usadas = midias_usadas(corpo)
    faltando = [n for n in usadas if not os.path.exists(os.path.join(Estado.videos, n))]
    if faltando:
        raise RuntimeError('mídia não encontrada na pasta: ' + ', '.join(faltando))
    montar_pasta()
    destino = os.path.join(os.path.dirname(Estado.pasta), f'{Estado.chave}.zip')
    tmp = destino + '.parcial'
    raiz = Estado.chave + '/'
    with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as z:
        z.write(os.path.join(Estado.pasta, 'editor.py'), raiz + 'editor.py')
        z.writestr(raiz + 'casos.html', corpo)
        z.writestr(raiz + 'tarefa.txt', f'{Estado.chave}\n{Estado.resumo}\n{Estado.url}\n')
        z.writestr(raiz + f'Abrir casos {Estado.chave}.bat', BAT_PACOTE.replace('@@CHAVE@@', Estado.chave).replace('\n', '\r\n'))
        z.writestr(raiz + 'LEIA-ME.txt', LEIA.replace('@@CHAVE@@', Estado.chave))
        z.writestr(raiz + f'{Estado.chave} - ver sem Python.html', pagina_leitura(corpo))
        for n in usadas:  # vídeo/imagem já são comprimidos: guardar sem recomprimir
            z.write(os.path.join(Estado.videos, n), raiz + 'videos/' + n, compress_type=zipfile.ZIP_STORED)
    os.replace(tmp, destino)
    return {'caminho': destino, 'midias': len(usadas), 'mb': round(os.path.getsize(destino) / 1048576, 1)}


class Manipulador(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def responder(self, codigo, corpo=b'', tipo='text/plain; charset=utf-8'):
        self.send_response(codigo)
        self.send_header('Content-Type', tipo)
        self.send_header('Content-Length', str(len(corpo)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        if corpo and self.command != 'HEAD':
            self.wfile.write(corpo)

    def json(self, codigo, dados):
        self.responder(codigo, json.dumps(dados, ensure_ascii=False).encode(), 'application/json; charset=utf-8')

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        caminho = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if caminho in ('/', '/index.html'):
            corpo = open(Estado.arquivo, encoding='utf8').read() if os.path.exists(Estado.arquivo) else '<p></p>'
            e = html.escape
            pag = (PAGINA.replace('@@CHAVE@@', e(Estado.chave)).replace('@@URL@@', e(Estado.url))
                   .replace('@@RESUMO@@', e(Estado.resumo)).replace('@@MODO@@', 'portatil' if PORTATIL else '').replace('@@CORPO@@', corpo))
            return self.responder(200, pag.encode('utf8'), 'text/html; charset=utf-8')
        if caminho.startswith('/videos/'):
            return self.arquivo(os.path.join(Estado.videos, seguro(caminho[8:])))
        self.responder(404, b'nao encontrado')

    def arquivo(self, caminho):
        if not os.path.isfile(caminho):
            return self.responder(404, b'nao encontrado')
        total = os.path.getsize(caminho)
        ini, fim, parcial = 0, total - 1, False
        m = re.match(r'bytes=(\d*)-(\d*)', self.headers.get('Range') or '')
        if m and (m.group(1) or m.group(2)):
            if m.group(1):
                ini = int(m.group(1))
                if m.group(2):
                    fim = min(int(m.group(2)), total - 1)
            else:
                ini = max(0, total - int(m.group(2)))
            parcial = True
        tam = fim - ini + 1
        self.send_response(206 if parcial else 200)
        self.send_header('Content-Type', TIPOS.get(os.path.splitext(caminho)[1].lower(), 'application/octet-stream'))
        self.send_header('Content-Length', str(tam))
        self.send_header('Accept-Ranges', 'bytes')
        if parcial:
            self.send_header('Content-Range', f'bytes {ini}-{fim}/{total}')
        self.end_headers()
        if self.command == 'HEAD':
            return
        with open(caminho, 'rb') as f:
            f.seek(ini)
            while tam > 0:
                b = f.read(min(1 << 18, tam))
                if not b:
                    break
                try:
                    self.wfile.write(b)
                except (BrokenPipeError, ConnectionResetError):
                    return
                tam -= len(b)

    def ler(self):
        n = int(self.headers.get('Content-Length') or 0)
        partes = []
        while n > 0:
            b = self.rfile.read(min(1 << 18, n))
            if not b:
                break
            partes.append(b)
            n -= len(b)
        return b''.join(partes)

    def do_POST(self):
        p = urllib.parse.urlsplit(self.path)
        q = urllib.parse.parse_qs(p.query)
        try:
            if p.path == '/api/salvar':
                gravar_conteudo(self.ler().decode('utf8'))
                gravar_leitura()
                print(f'  salvo {datetime.now():%H:%M:%S}')
                return self.json(200, {'ok': True})
            if p.path == '/api/midia':
                nome = seguro((q.get('nome') or [''])[0])
                if not nome or os.path.splitext(nome)[1].lower() not in TIPOS:
                    return self.json(400, {'erro': 'só vídeo ou imagem'})
                dados = self.ler()
                base, ext = os.path.splitext(nome)
                final, n = nome, 2
                while os.path.exists(os.path.join(Estado.videos, final)):
                    with open(os.path.join(Estado.videos, final), 'rb') as f:
                        if f.read() == dados:  # mesmo arquivo: reaproveita
                            break
                    final = f'{base}-{n}{ext}'
                    n += 1
                destino = os.path.join(Estado.videos, final)
                if not os.path.exists(destino):
                    with open(destino, 'wb') as f:
                        f.write(dados)
                print(f'  mídia gravada: {final} ({len(dados) / 1048576:.1f} MB)')
                return self.json(200, {'nome': final, 'html': figura(final)})
            if p.path == '/api/pacote':
                return self.json(200, gerar_pacote())
            if p.path == '/api/jira':
                return self.json(200, {'html': carregar_do_jira()})
        except Exception as e:
            return self.json(500, {'erro': str(e)})
        self.json(404, {'erro': 'rota desconhecida'})


class Servidor(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    args = sys.argv[1:]
    if PORTATIL:
        linhas = open(os.path.join(AQUI, 'tarefa.txt'), encoding='utf8').read().splitlines() + ['', '', '']
        Estado.chave, Estado.resumo, Estado.url = linhas[0].strip(), linhas[1].strip(), linhas[2].strip()
        Estado.pasta, Estado.videos = AQUI, os.path.join(AQUI, 'videos')
        Estado.arquivo = os.path.join(AQUI, 'casos.html')
        os.makedirs(Estado.videos, exist_ok=True)
        return servir()
    if not args:
        sys.exit(__doc__)
    chave = args[0].strip().upper()
    if re.fullmatch(r'\d+', chave):
        chave = 'NMTZ-' + chave
    Estado.chave, Estado.numero = chave, chave.split('-')[-1]
    Estado.url = f'https://nimitz.atlassian.net/browse/{chave}'
    Estado.pasta = os.path.join(DOCS, chave)
    Estado.videos = os.path.join(Estado.pasta, 'videos')
    Estado.arquivo = os.path.join(Estado.pasta, 'casos.html')
    os.makedirs(Estado.pasta, exist_ok=True)
    os.makedirs(Estado.videos, exist_ok=True)
    resumo_txt = os.path.join(Estado.pasta, 'resumo.txt')
    tarefa_txt = os.path.join(Estado.pasta, 'tarefa.txt')
    if os.path.exists(tarefa_txt):
        Estado.resumo = (open(tarefa_txt, encoding='utf8').read().splitlines() + ['', ''])[1].strip()
    elif os.path.exists(resumo_txt):
        Estado.resumo = open(resumo_txt, encoding='utf8').read().strip()

    if '--md' in args:  # versão completa dos casos (a que não coube no campo do Jira)
        sys.path.insert(0, AQUI)
        sys.path.insert(0, os.path.join(os.path.dirname(AQUI), 'scripts'))
        import documentacao as doc, enviar_jira as ej
        adf = {'type': 'doc', 'content': ej.montar(open(args[args.index('--md') + 1], encoding='utf8').read())}
        if not Estado.resumo:
            Estado.resumo = doc.t.get(f'/rest/api/3/issue/{chave}?fields=summary')['fields']['summary'].strip()
            with open(resumo_txt, 'w', encoding='utf8') as f:
                f.write(Estado.resumo)
        doc.bloco_midia = lambda c, n, j='': figura(os.path.basename(c)) if c and os.path.exists(c) else ''
        gravar_conteudo(doc.Render(lambda a: ('', '', ''), doc.videos_por_nome(Estado.videos, 'caso'), 'caso').doc(adf))
        print(f'  casos carregados de {args[args.index("--md") + 1]}')
    elif '--do-jira' in args or not os.path.exists(Estado.arquivo):
        print(f'  carregando os Casos de testes de {chave} do Jira...')
        carregar_do_jira()
    montar_pasta()
    if '--so-preparar' in args:
        print(f'  pronto: {Estado.pasta}')
        return

    servir()


def montar_pasta():
    """Deixa a pasta da tarefa pronta para zipar: editor, atalho, leia-me, tarefa.txt e versão sem Python."""
    os.makedirs(Estado.videos, exist_ok=True)
    if not PORTATIL:
        shutil.copy2(os.path.abspath(__file__), os.path.join(Estado.pasta, 'editor.py'))
        with open(os.path.join(Estado.pasta, 'tarefa.txt'), 'w', encoding='utf8') as f:
            f.write(f'{Estado.chave}\n{Estado.resumo}\n{Estado.url}\n')
        with open(os.path.join(Estado.pasta, f'Abrir casos {Estado.chave}.bat'), 'w', encoding='utf8', newline='\r\n') as f:
            f.write(BAT_PACOTE.replace('@@CHAVE@@', Estado.chave))
        with open(os.path.join(Estado.pasta, 'LEIA-ME.txt'), 'w', encoding='utf8') as f:
            f.write(LEIA.replace('@@CHAVE@@', Estado.chave))
        for velho in ('resumo.txt',):
            if os.path.exists(os.path.join(Estado.pasta, velho)):
                os.remove(os.path.join(Estado.pasta, velho))
    gravar_leitura()


def gravar_leitura():
    if os.path.exists(Estado.arquivo):
        corpo = open(Estado.arquivo, encoding='utf8').read()
        with open(os.path.join(Estado.pasta, f'{Estado.chave} - ver sem Python.html'), 'w', encoding='utf8') as f:
            f.write(pagina_leitura(corpo))


def servir():
    porta = next(p for p in range(8400, 8500) if socket.socket().connect_ex(('127.0.0.1', p)) != 0)
    endereco = f'http://127.0.0.1:{porta}/'
    print(f'\n  {Estado.chave} - Casos de testes')
    print(f'  texto : {Estado.arquivo}')
    print(f'  vídeos: {Estado.videos}')
    print(f'  página: {endereco}')
    print('\n  Deixe esta janela aberta enquanto edita. Para encerrar, feche a janela.\n')
    srv = Servidor(('127.0.0.1', porta), Manipulador)
    threading.Timer(0.5, lambda: webbrowser.open(endereco)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
