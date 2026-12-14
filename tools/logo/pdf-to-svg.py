"""Converte a logo oficial da ABX Soluções (PDF vetorial do Illustrator, enviado pelo cliente) em SVG.

Fontes (nesta pasta):
  Logotipo-ABX-Novo.pdf         colorida: "abx" e "SOLUÇÕES" em #2B296E, detalhe em #00AEEF
  Logotipo-ABX-Novo-Branco.pdf  negativa: "abx" e "SOLUÇÕES" em branco, detalhe em #00AEEF
Requisitos: pip install pymupdf
Uso: python -P tools/logo/pdf-to-svg.py tools/logo src/assets/img/logos
Gera:
  abx-solucoes.svg         logo completa, colorida (fundos claros)
  abx-solucoes-branco.svg  logo completa, negativa (fundos escuros)
  abx-marca.svg            só o "abx", sem SOLUÇÕES (vira o favicon e os ícones do app)

Nada é redesenhado: as curvas saem do PDF como estão. O texto "SOLUÇÕES" (Montserrat Regular no
PDF) vira contorno pelos glifos que o próprio PDF embute. O script só aplica as transformações,
junta os contornos por cor e recorta o quadro na arte.
"""
import re
import sys
from pathlib import Path

import pymupdf

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
NUM = r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?"


def matrix(attr):
    a, b, c, d, e, f = (float(v) for v in re.findall(NUM, attr))
    return lambda x, y: (a * x + c * y + e, b * x + d * y + f)


def parse(d, tf):
    """Path SVG (comandos absolutos M L H V C Z, como o MuPDF gera) -> lista de subpaths em coordenadas da página."""
    toks = re.findall(rf"[MLHVCZmlhvcz]|{NUM}", d)
    subs, cur, cmd, i, x, y = [], None, None, 0, 0.0, 0.0
    while i < len(toks):
        t = toks[i]
        if t.isalpha():
            if t.islower():
                raise ValueError(f"comando relativo inesperado: {t}")
            cmd = t
            i += 1
            if cmd == "Z":
                cur.append(("Z",))
                x, y = cur[0][1]
            continue
        if cmd == "M":
            x, y = float(toks[i]), float(toks[i + 1])
            i += 2
            cur = [("M", tf(x, y))]
            subs.append(cur)
            cmd = "L"  # pares seguintes de um M são L implícitos
        elif cmd in ("L", "H", "V"):
            if cmd == "L":
                x, y = float(toks[i]), float(toks[i + 1])
                i += 2
            elif cmd == "H":
                x = float(toks[i])
                i += 1
            else:
                y = float(toks[i])
                i += 1
            cur.append(("L", tf(x, y)))
        elif cmd == "C":
            v = [float(t) for t in toks[i : i + 6]]
            i += 6
            cur.append(("C", tf(v[0], v[1]), tf(v[2], v[3]), tf(v[4], v[5])))
            x, y = v[4], v[5]
        else:
            raise ValueError(f"comando não tratado: {cmd}")
    return subs


def extract(pdf):
    """{cor: [subpaths]} da logo, separando o 'abx' (formas) do 'SOLUÇÕES' (glifos)."""
    svg = pymupdf.open(pdf)[0].get_svg_image(text_as_path=True)
    glyphs = dict(re.findall(r'<path id="(font_[\w]+)" d="([^"]+)"', svg))
    body = svg.split("</defs>", 1)[1]  # fora do <defs> (glifos e o clipPath da prancheta)
    shapes, text = [], []
    for m in re.finditer(r'<path transform="(matrix\([^)]+\))" d="([^"]+)" fill="(#[0-9a-f]{6})"/>', body):
        tf, d, fill = m.groups()
        shapes.append((fill, parse(d, matrix(tf))))
    for m in re.finditer(r'<use[^>]*xlink:href="#(font_[\w]+)" transform="(matrix\([^)]+\))" fill="(#[0-9a-f]{6})"/>', body):
        gid, tf, fill = m.groups()
        text.append((fill, parse(glyphs[gid], matrix(tf))))
    assert len(shapes) == 4 and len(text) == 8, (pdf, len(shapes), len(text))
    return shapes, text


def bbox(items):
    """Caixa exata da tinta: extremos dos pontos e amostragem das curvas."""
    xs, ys = [], []
    for _, subs in items:
        for sub in subs:
            p = None
            for seg in sub:
                if seg[0] in ("M", "L"):
                    p = seg[1]
                    xs.append(p[0]); ys.append(p[1])
                elif seg[0] == "C":
                    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p, *seg[1:]
                    for k in range(1, 65):
                        t = k / 64
                        u = 1 - t
                        xs.append(u**3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t**3 * x3)
                        ys.append(u**3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t**3 * y3)
                    p = seg[3]
    return min(xs), min(ys), max(xs), max(ys)


def fmt(v):
    t = f"{v:.1f}".rstrip("0").rstrip(".")
    if t in ("-0", ""):
        t = "0"
    if t.startswith("0."):
        t = t[1:]
    elif t.startswith("-0."):
        t = "-" + t[2:]
    return t


def nums(vals):
    out = ""
    for v in vals:
        t = fmt(v)
        # separador só quando necessário: sinal de menos ou ponto que não pode colar no número anterior
        need = out and not t.startswith("-") and not (t.startswith(".") and "." in re.split(r"[-\s]", out)[-1])
        out += (" " if need else "") + t
    return out


def to_d(subs, ox, oy):
    """Comandos relativos com 1 casa decimal, sem erro acumulado (o ponto corrente é o arredondado)."""
    q = lambda p: (round(p[0] - ox, 1), round(p[1] - oy, 1))
    out = []
    for sub in subs:
        cx, cy = q(sub[0][1])
        start = (cx, cy)
        out.append("M" + nums([cx, cy]))
        for seg in sub[1:]:
            if seg[0] == "L":
                x, y = q(seg[1])
                dx, dy = x - cx, y - cy
                out.append("h" + nums([dx]) if abs(dy) < 0.05 else "v" + nums([dy]) if abs(dx) < 0.05 else "l" + nums([dx, dy]))
                cx, cy = x, y
            elif seg[0] == "C":
                a, b, c = q(seg[1]), q(seg[2]), q(seg[3])
                out.append("c" + nums([a[0] - cx, a[1] - cy, b[0] - cx, b[1] - cy, c[0] - cx, c[1] - cy]))
                cx, cy = c
            else:
                out.append("z")
                cx, cy = start
    return "".join(out)


def write(name, items, box):
    x0, y0, x1, y1 = box
    by_fill = {}
    for fill, subs in items:
        by_fill.setdefault(fill, []).extend(subs)
    paths = "".join(f'<path fill="{f}" d="{to_d(s, x0, y0)}"/>' for f, s in by_fill.items())
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {fmt(x1 - x0)} {fmt(y1 - y0)}">{paths}</svg>\n'
    (OUT / name).write_text(svg, encoding="utf-8", newline="\n")
    print(f"{name}: {fmt(x1 - x0)} x {fmt(y1 - y0)} (origem no PDF {fmt(x0)},{fmt(y0)}), {len(svg)} bytes, cores {list(by_fill)}")


def snap(box):
    """Quadro com 1 casa decimal, sempre por fora da tinta."""
    import math
    x0, y0, x1, y1 = box
    return math.floor(x0 * 10) / 10, math.floor(y0 * 10) / 10, math.ceil(x1 * 10) / 10, math.ceil(y1 * 10) / 10


OUT.mkdir(parents=True, exist_ok=True)
color_shapes, color_text = extract(SRC / "Logotipo-ABX-Novo.pdf")
white_shapes, white_text = extract(SRC / "Logotipo-ABX-Novo-Branco.pdf")

full = snap(bbox(color_shapes + color_text))
assert snap(bbox(white_shapes + white_text)) == full, "as duas versões do PDF deveriam ter a mesma geometria"

write("abx-solucoes.svg", color_shapes + color_text, full)
write("abx-solucoes-branco.svg", white_shapes + white_text, full)
write("abx-marca.svg", color_shapes, snap(bbox(color_shapes)))
