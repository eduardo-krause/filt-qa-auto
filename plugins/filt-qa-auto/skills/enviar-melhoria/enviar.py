"""Junta as mudanças locais do plugin e abre um PR.

  python enviar.py preparar [--origem PASTA_DO_CLONE]
  python enviar.py enviar --titulo "..." --corpo arquivo.md [--avisos-conferidos]

preparar não publica nada. enviar faz o fork (se preciso), o push e o PR.
"""
import argparse, json, re, shutil, stat, subprocess, sys
from datetime import datetime
from pathlib import Path

REPO = "eduardo-krause/filt-qa-auto"
PLUGIN = "plugins/filt-qa-auto"
PLUGIN_JSON = PLUGIN + "/.claude-plugin/plugin.json"
CASA = Path.home() / ".claude"
TRABALHO = CASA / "filt-qa-auto" / "envio"
CLONE = TRABALHO / "repo"
EXTENSOES = {".js", ".py", ".md", ".json", ".sh", ".html", ".txt"}
IGNORAR_PASTAS = {"node_modules", "__pycache__", ".git"}
IGNORAR_NOMES = {"config.json", "package-lock.json"}
SENSIVEL = {
    "CPF/CNPJ": r"(?<!\d)(\d{11}|\d{14}|\d{3}\.\d{3}\.\d{3}-\d{2})(?!\d)",
    "e-mail": r"[\w.+-]+@[\w-]+\.[a-z]{2,}(\.[a-z]{2})?",
    "senha/token no código": r"(?i)(senha|password|passwd|token|secret|api[_-]?key)\w*['\"]?\s*[:=]\s*['\"][^'\"\s]{4,}['\"]",
    "chave do GitHub": r"gh[opsu]_\w{20,}",
    "servidor/IP interno": r"(?<![\d.])(10|192\.168|144\.22)(\.\d{1,3}){2,3}(?![\d.])|rds\.amazonaws\.com",
}


def rodar(*cmd, cwd=None, ok=True):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if ok and r.returncode:
        sys.exit(f"ERRO em: {' '.join(cmd)}\n{r.stdout}{r.stderr}")
    return r


def git(*args, ok=True):
    return rodar("git", "-c", "core.autocrlf=true", "-c", "core.quotepath=false",
                 "-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential",
                 *args, cwd=CLONE, ok=ok)


def usuario():
    if not shutil.which("gh") or not shutil.which("git"):
        sys.exit("ERRO: instale o git e o GitHub CLI (winget install Git.Git GitHub.cli).")
    r = rodar("gh", "api", "user", ok=False)
    if r.returncode:
        sys.exit("ERRO: entre no GitHub primeiro: gh auth login")
    return json.loads(r.stdout)


def arquivos(raiz):
    achados = {}
    for p in raiz.rglob("*"):
        rel = p.relative_to(raiz)
        if (p.is_file() and not IGNORAR_PASTAS & set(rel.parts) and p.name not in IGNORAR_NOMES
                and p.suffix in EXTENSOES):
            achados[rel.as_posix()] = p
    return achados


def instalado():
    dados = json.loads((CASA / "plugins" / "installed_plugins.json").read_text(encoding="utf-8"))
    entradas = dados["plugins"].get("filt-qa-auto@filt-qa-auto")
    if not entradas:
        sys.exit("ERRO: o plugin filt-qa-auto não está instalado.")
    return entradas[0]


def commit_base(info):
    sha = info.get("gitCommitSha")
    if sha and not git("cat-file", "-e", sha + "^{commit}", ok=False).returncode:
        return sha
    if not git("cat-file", "-e", info["version"] + "^{commit}", ok=False).returncode:
        return info["version"]
    busca = f'"version": "{info["version"]}"'
    commits = git("log", "--format=%H", "-S", busca, "origin/master", "--", PLUGIN_JSON).stdout.split()
    if not commits:
        sys.exit(f"ERRO: não achei no repositório a versão instalada ({info['version']}).")
    return commits[-1]


def apagar(pasta):
    def liberar(func, caminho, _):
        Path(caminho).chmod(stat.S_IWRITE)
        func(caminho)
    # esvazia sem apagar a própria pasta: no Windows ela fica presa se há um terminal dentro
    for item in pasta.glob("*") if pasta.exists() else []:
        if item.is_dir():
            shutil.rmtree(item, onerror=liberar)
        else:
            item.chmod(stat.S_IWRITE)
            item.unlink()


def preparar(origem):
    usuario()
    apagar(CLONE)
    TRABALHO.mkdir(parents=True, exist_ok=True)
    rodar("git", "clone", "-q", f"https://github.com/{REPO}.git", str(CLONE))

    if origem:
        origem = Path(origem).resolve()
        base = rodar("git", "rev-parse", "HEAD", cwd=origem).stdout.strip()
        if git("cat-file", "-e", base + "^{commit}", ok=False).returncode:
            sys.exit("ERRO: o clone de origem tem commits que não estão no GitHub.")
        fonte = origem / PLUGIN
    else:
        info = instalado()
        fonte = Path(info["installPath"])
        base = commit_base(info)

    git("checkout", "-q", "-B", "melhoria", base)
    locais, do_repo = arquivos(fonte), arquivos(CLONE / PLUGIN)
    for rel, p in locais.items():
        destino = CLONE / PLUGIN / rel
        destino.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, destino)
    for rel in set(do_repo) - set(locais):
        do_repo[rel].unlink()
    git("add", "-A", PLUGIN)
    # o manifesto não muda por aqui: a versão é o próprio commit
    git("checkout", "-q", base, "--", PLUGIN_JSON)

    if not git("diff", "--cached", "--quiet", ok=False).returncode:
        git("checkout", "-q", "-B", "melhoria", "origin/master")
        sys.exit("NADA: nenhuma mudança local em relação ao repositório.")
    git("-c", "user.name=filt-qa-auto", "-c", "user.email=noreply@localhost", "commit", "-q", "-m", "melhoria")
    r = git("-c", "user.name=filt-qa-auto", "-c", "user.email=noreply@localhost",
            "rebase", "-q", "origin/master", ok=False)
    if r.returncode:
        conflitos = git("diff", "--name-only", "--diff-filter=U").stdout
        sys.exit(f"CONFLITO com o que já está no repositório, em:\n{conflitos}\n"
                 f"Resolva os arquivos em {CLONE}, rode git add neles e git rebase --continue.")
    revisar()


def avisos():
    achados, arquivo = [], ""
    for linha in git("diff", "origin/master", "HEAD", "-U0").stdout.splitlines():
        if linha.startswith("+++ "):
            arquivo = linha[6:]
        elif linha.startswith("+"):
            for nome, padrao in SENSIVEL.items():
                if re.search(padrao, linha[1:]):
                    achados.append(f"{nome} | {arquivo}: {linha[1:].strip()[:120]}")
    return achados


def revisar():
    resumo = git("diff", "--stat", "--name-status", "origin/master", "HEAD").stdout
    if not resumo.strip():
        sys.exit("NADA: o repositório já tem essas mudanças.")
    diff = TRABALHO / "mudancas.diff"
    diff.write_text(git("diff", "origin/master", "HEAD").stdout, encoding="utf-8")
    print(f"Arquivos (D = apagado):\n{resumo}\nDiff completo: {diff}\nClone: {CLONE}")
    achados = avisos()
    if achados:
        print("\nAVISOS (o repositório é público):\n" + "\n".join(achados))


def enviar(titulo, corpo, avisos_conferidos):
    eu = usuario()
    login = eu["login"]
    if not CLONE.exists() or (CLONE / ".git" / "rebase-merge").exists():
        sys.exit("ERRO: rode 'preparar' primeiro (ou termine o rebase).")
    if git("status", "--porcelain").stdout.strip():
        git("add", "-A", PLUGIN)
        git("-c", "user.name=filt-qa-auto", "-c", "user.email=noreply@localhost", "commit", "-q", "-m", "ajustes")
    # sem isto, o reset abaixo desfaria o que entrou no master depois
    git("fetch", "-q", "origin")
    r = git("-c", "user.name=filt-qa-auto", "-c", "user.email=noreply@localhost",
            "rebase", "-q", "origin/master", ok=False)
    if r.returncode:
        sys.exit(f"CONFLITO com o master. Resolva em {CLONE}, rode git rebase --continue e envie de novo.")
    if avisos() and not avisos_conferidos:
        sys.exit("ERRO: há avisos de dado sensível. Corrija no clone ou confirme com a pessoa.")

    ramo = f"melhoria/{login}-{datetime.now():%Y%m%d-%H%M%S}".lower()

    git("add", "-A", PLUGIN)
    git("reset", "-q", "--soft", "origin/master")
    git("-c", f"user.name={login}", "-c", f"user.email={eu['id']}+{login}@users.noreply.github.com",
        "commit", "-q", "-m", titulo)

    destino, cabeca = REPO, ramo
    if login.lower() != REPO.split("/")[0].lower():
        perm = json.loads(rodar("gh", "repo", "view", REPO, "--json", "viewerPermission").stdout)
        if perm["viewerPermission"] not in ("ADMIN", "MAINTAIN", "WRITE"):
            rodar("gh", "repo", "fork", REPO, "--clone=false")
            destino, cabeca = f"{login}/{REPO.split('/')[1]}", f"{login}:{ramo}"
    git("push", "-q", "--force", f"https://github.com/{destino}.git", f"HEAD:refs/heads/{ramo}")
    r = rodar("gh", "pr", "create", "-R", REPO, "--base", "master", "--head", cabeca,
              "--title", titulo, "--body-file", corpo)
    print(r.stdout.strip())


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="acao", required=True)
    sub.add_parser("preparar").add_argument("--origem")
    e = sub.add_parser("enviar")
    e.add_argument("--titulo", required=True)
    e.add_argument("--corpo", required=True)
    e.add_argument("--avisos-conferidos", action="store_true")
    a = ap.parse_args()
    if a.acao == "preparar":
        preparar(a.origem)
    else:
        enviar(a.titulo, str(Path(a.corpo).resolve()), a.avisos_conferidos)
