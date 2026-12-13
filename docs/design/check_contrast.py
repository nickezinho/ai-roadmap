#!/usr/bin/env python3
"""Confere contraste WCAG 2.x dos pares de tokens.css nos dois temas.

Uso: python3 docs/design/check_contrast.py [--md]
Sai com código 1 se algum par ficar abaixo do mínimo. Só usa a biblioteca padrão.
"""
import pathlib
import re
import sys

CSS = re.sub(r"/\*.*?\*/", "", (pathlib.Path(__file__).parent / "tokens.css").read_text("utf-8"), flags=re.S)


def block(selector):
    body = re.search(re.escape(selector) + r"\s*\{([^}]*)\}", CSS).group(1)
    return dict(re.findall(r"--([\w-]+):\s*(#[0-9a-f]{6})\b", body))


THEMES = {"escuro": block('[data-theme="dark"]'), "claro": block('[data-theme="light"]')}


def luminance(color):
    channels = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


SURFACES = ["bg", "surface", "raised", "hover", "code-bg"]
STATES = ["locked", "available", "in-progress", "completed", "mastered"]
dark = THEMES["escuro"]
assert dark.keys() == THEMES["claro"].keys(), "os temas não definem os mesmos tokens"

TEXT, UI = 4.5, 3.0
groups = []  # (nome, frentes, fundos, mínimo)
for token in ("fg", "fg-muted", "fg-subtle", "brand", "danger", "success", "warning", "info"):
    groups.append((token, [token], SURFACES, TEXT))
for state in STATES:
    groups.append((f"state-{state}", [f"state-{state}"], SURFACES + [f"state-{state}-soft"], TEXT))
for token in (t for t in dark if t.startswith("cat-")):
    groups.append((token, [token], SURFACES, TEXT))
for token in (t for t in dark if t.startswith("syn-")):
    groups.append((token, [token], ["code-bg"], TEXT))
for token in ("brand", "danger", "success", "warning", "info"):
    groups.append((f"{token} no próprio fundo suave", [token], [f"{token}-soft"], TEXT))
softs = [t for t in dark if t.endswith("-soft")]
groups.append(("fg e fg-muted em todo fundo suave", ["fg", "fg-muted"], softs, TEXT))
groups.append(("texto do botão primário e destrutivo", ["bg"], ["fg", "danger"], TEXT))
groups.append(("line-strong (borda de controle)", ["line-strong"], SURFACES, UI))
groups.append(("edge (aresta)", ["edge"], ["bg"], UI))
groups.append(("edge-active (aresta)", ["edge-active"], ["bg"], UI))

pairs = failures = 0
markdown = "--md" in sys.argv
if markdown:
    print("| Par | Mínimo | Escuro, pior caso | Claro, pior caso |\n|---|---|---|---|")
for name, fronts, backs, minimum in groups:
    cells = []
    for theme, colors in THEMES.items():
        results = [(ratio(colors[f], colors[b]), f, b) for f in fronts for b in backs]
        pairs += len(results)
        for value, f, b in results:
            if value < minimum:
                failures += 1
                print(f"FALHA {theme}: {f} sobre {b} = {value:.2f}, mínimo {minimum}", file=sys.stderr)
        value, _, worst = min(results)
        cells.append(f"{int(value * 100) / 100:.2f} em `{worst}`")
    if markdown:
        print(f"| {name} | {minimum} | {cells[0]} | {cells[1]} |")
    else:
        print(f"{name:40} min {minimum}  escuro {cells[0]:34} claro {cells[1]}")
print(f"\n{pairs} pares, {failures} falhas", file=sys.stderr if markdown else sys.stdout)
sys.exit(bool(failures))
