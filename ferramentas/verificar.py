#!/usr/bin/env python3
"""Confere a ementa e os textos do Beaver.flow sem depender de nada além do Python.

- js/ementa.js tem os 10 mundos do GDD, na ordem, e cada ato aponta para mundos que existem;
- o nível avançado tem as 14 missões (testes/avancado.test.mjs confere se são as mesmas do jogo);
- todo campo bilíngue tem texto em pt e en;
- js/textos.js tem as mesmas chaves em pt e en;
- toda chave data-t / data-t-aria da ementa/index.html existe em js/textos.js.
Uso: python3 ferramentas/verificar.py
"""
import json
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MUNDOS_GDD = ["Source", "Flow", "Reservoir", "Layers", "Quality",
              "Schedule", "Rapids", "Scale", "Trace", "Cloud"]
erros = []


def carregar(arquivo, nome):
    """Executa o arquivo JS no Node e devolve window.<nome> como JSON."""
    codigo = ("const window={};" + (RAIZ / arquivo).read_text(encoding="utf-8") +
              ";process.stdout.write(JSON.stringify(window." + nome + "));")
    saida = subprocess.run(["node", "-e", codigo], capture_output=True, text=True, check=True)
    return json.loads(saida.stdout)


def bilingue(obj, onde):
    if isinstance(obj, dict):
        if set(obj.keys()) & {"pt", "en"}:
            for lingua in ("pt", "en"):
                if not str(obj.get(lingua, "")).strip():
                    erros.append(f"{onde}: falta o texto em {lingua}")
            return
        for chave, valor in obj.items():
            bilingue(valor, f"{onde}.{chave}")
    elif isinstance(obj, list):
        for i, valor in enumerate(obj):
            bilingue(valor, f"{onde}[{i}]")


ementa = carregar("js/ementa.js", "EMENTA")
nomes = [m["nome"] for m in ementa["mundos"]]
if nomes != MUNDOS_GDD:
    erros.append(f"mundos fora do GDD: {nomes}")
numeros = [m["n"] for m in ementa["mundos"]]
if numeros != [f"{i:02d}" for i in range(1, 11)]:
    erros.append(f"numeração dos mundos: {numeros}")
nos_atos = [n for ato in ementa["atos"] for n in ato["mundos"]]
if nos_atos != numeros:
    erros.append(f"os atos precisam cobrir cada mundo uma vez, em ordem: {nos_atos}")
if len(ementa["atos"]) != 4:
    erros.append("o GDD tem 4 atos")
if len(ementa["ciclo"]) != 5:
    erros.append("o ciclo da missão do GDD tem 5 etapas")
for m in ementa["mundos"]:
    for campo in ("competencia", "missao", "evidencia"):
        if campo not in m:
            erros.append(f"mundo {m['n']}: falta {campo}")
avancadas = [m for e in ementa["avancado"] for m in e["missoes"]]
if len(avancadas) != 14:
    erros.append(f"o nível avançado tem 14 missões, a ementa lista {len(avancadas)}")
bilingue(ementa, "EMENTA")

textos = carregar("js/textos.js", "TEXTOS")
pt, en = set(textos["pt"]), set(textos["en"])
for chave in sorted(pt ^ en):
    erros.append(f"textos: a chave {chave} não existe nos dois idiomas")
for lingua in ("pt", "en"):
    for chave, valor in textos[lingua].items():
        if not str(valor).strip():
            erros.append(f"textos.{lingua}.{chave} está vazio")

html = (RAIZ / "ementa" / "index.html").read_text(encoding="utf-8")
for chave in sorted(set(re.findall(r'data-t(?:-aria)?="([^"]+)"', html))):
    if chave not in pt:
        erros.append(f"ementa/index.html usa data-t=\"{chave}\", que não está em js/textos.js")
if re.search(r"<script>(?!\s*</script>)|\sstyle=\"|\son[a-z]+=\"", html):
    erros.append("ementa/index.html tem script, estilo ou evento inline (a CSP bloqueia)")

if erros:
    print("Problemas encontrados:")
    for e in erros:
        print(" -", e)
    sys.exit(1)
print(f"Tudo certo: {len(nomes)} mundos, {len(ementa['atos'])} atos, {len(pt)} textos em PT e EN.")
