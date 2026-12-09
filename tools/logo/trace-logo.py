"""Vetoriza a logo oficial da ABX Soluções (Logotipo-ABX-Novo.png, 2 cores chapadas) com potrace.

Fonte: https://abxtelecom.com.br/wp-content/uploads/2024/03/Logotipo-ABX-Novo-scaled.png (cópia nesta pasta).
Requisitos: pip install potracer numpy pillow
Uso: python -P tools/logo/trace-logo.py tools/logo/Logotipo-ABX-Novo.png src/assets/img/logos
Gera: abx-solucoes.svg (logo completa) e abx-marca.svg (só "abx", sem SOLUÇÕES; vira o favicon).
Conferência: o SVG renderizado difere do PNG em ~0,003% dos pixels.
"""
import sys
import numpy as np
import potrace
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
SCALE = 2  # super-amostragem antes do limiar, para bordas sub-pixel
NAVY, CYAN = (0x2B, 0x29, 0x6E), (0x00, 0xAE, 0xEF)
MARK_ROWS = (150, 1180)  # faixa do "abx" (178..1113) com folga; SOLUÇÕES fica em 1261..1416

img = np.asarray(Image.open(SRC).convert("RGBA")).astype(np.float32)
rgb, alpha = img[..., :3], img[..., 3]
d_navy = ((rgb - NAVY) ** 2).sum(-1)
d_cyan = ((rgb - CYAN) ** 2).sum(-1)
is_cyan = d_cyan < d_navy


def coverage(sel):
    cov = np.where(sel, alpha, 0).astype(np.uint8)
    im = Image.fromarray(cov, "L")
    return im.resize((im.width * SCALE, im.height * SCALE), Image.Resampling.BICUBIC)


def trace(cov_img, y0=0, y1=None):
    a = np.asarray(cov_img)
    if y1 is not None:
        a = a.copy()
        a[: y0 * SCALE] = 0
        a[y1 * SCALE :] = 0
    mask = a >= 128
    # potracer inverte o bitmap ao criar: passa o negativo para traçar a máscara
    path = potrace.Bitmap(~mask).trace(turdsize=4 * SCALE * SCALE, alphamax=1.0, opticurve=True, opttolerance=0.2)
    return path


def pt(p):
    return (float(p[0]) if not hasattr(p, "x") else float(p.x), float(p[1]) if not hasattr(p, "y") else float(p.y))


def to_d(path, ox, oy):
    """Path SVG compacto: comandos relativos, 1 casa decimal (sem erro acumulado)."""
    def f(v):
        t = f"{v:.1f}".rstrip("0").rstrip(".")
        t = "0" if t in ("-0", "") else t
        return t.replace("0.", ".", 1) if t.startswith("0.") else (("-" + t[2:]) if t.startswith("-0.") else t)

    def num(vals):
        out = ""
        for v in vals:
            t = f(v)
            out += t if (not out or t.startswith("-") or (t.startswith(".") and "." in out.split(" ")[-1].split("-")[-1] and not out.endswith(" "))) else " " + t
        return out

    q = lambda p: (round(pt(p)[0] / SCALE - ox, 1), round(pt(p)[1] / SCALE - oy, 1))
    out = []
    for curve in path:
        cx, cy = q(curve.start_point)
        out.append("M" + num([cx, cy]))
        for s in curve.segments:
            if s.is_corner:
                a, b = q(s.c), q(s.end_point)
                out.append("l" + num([a[0] - cx, a[1] - cy, b[0] - a[0], b[1] - a[1]]))
                cx, cy = b
            else:
                a, b, c = q(s.c1), q(s.c2), q(s.end_point)
                out.append("c" + num([a[0] - cx, a[1] - cy, b[0] - cx, b[1] - cy, c[0] - cx, c[1] - cy]))
                cx, cy = c
        out.append("z")
    return "".join(out)


def bbox(sel, y0=0, y1=None):
    m = sel & (alpha > 8)
    if y1 is not None:
        m = m.copy()
        m[:y0] = False
        m[y1:] = False
    ys, xs = np.nonzero(m)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


cov_navy, cov_cyan = coverage(~is_cyan), coverage(is_cyan)

for name, rows in (("abx-solucoes", None), ("abx-marca", MARK_ROWS)):
    y0, y1 = rows if rows else (0, None)
    x0, yy0, x1, yy1 = bbox(np.ones_like(is_cyan), y0, y1)
    pad = 2
    ox, oy, w, h = x0 - pad, yy0 - pad, (x1 - x0) + 2 * pad, (yy1 - yy0) + 2 * pad
    d_n = to_d(trace(cov_navy, y0, y1), ox, oy)
    d_c = to_d(trace(cov_cyan, y0, y1), ox, oy)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'
        f'<path fill="#2b296e" d="{d_n}"/><path fill="#00aeef" d="{d_c}"/></svg>'
    )
    with open(f"{OUT}/{name}.svg", "w", encoding="utf-8") as fh:
        fh.write(svg)
    print(name, w, h, len(svg))
