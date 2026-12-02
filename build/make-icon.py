#!/usr/bin/env python3
"""Generate the NUMI TYPE app icon: build/icon.png (512x512) + build/icon.ico.

Design: dark-navy rounded square, a bold letter "N" filled with the app's
cyan -> teal -> violet gradient, and three small keyboard-key dots beneath it.
Drawn at 4x and downscaled for smooth edges. Run: python3 build/make-icon.py
"""
from PIL import Image, ImageDraw

S = 2048  # master size
NAVY_TOP = (22, 32, 56)      # #162038
NAVY_BOTTOM = (13, 20, 38)   # #0D1426
CYAN = (34, 211, 238)        # #22D3EE
TEAL = (45, 212, 191)        # #2DD4BF
VIOLET = (167, 139, 250)     # #A78BFA


def vgrad(size, top, bottom):
    img = Image.new('RGB', (size, size), top)
    px = img.load()
    for y in range(size):
        t = y / (size - 1)
        c = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        for x in range(size):
            px[x, y] = c
    return img


def hgrad(size, stops):
    """Horizontal multi-stop gradient."""
    img = Image.new('RGB', (size, size))
    px = img.load()
    n = len(stops) - 1
    for x in range(size):
        t = (x / (size - 1)) * n
        i = min(int(t), n - 1)
        f = t - i
        c = tuple(round(stops[i][j] + (stops[i + 1][j] - stops[i][j]) * f) for j in range(3))
        for y in range(size):
            px[x, y] = c
    return img


def main():
    # --- background: navy vertical gradient inside a rounded square ---
    bg = vgrad(S, NAVY_TOP, NAVY_BOTTOM).convert('RGBA')
    mask = Image.new('L', (S, S), 0)
    md = ImageDraw.Draw(mask)
    r = int(S * 0.225)
    md.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=255)
    icon = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    icon.paste(bg, (0, 0), mask)

    # subtle inner border
    d = ImageDraw.Draw(icon)
    d.rounded_rectangle([6, 6, S - 7, S - 7], radius=r, outline=(148, 163, 184, 70), width=6)

    # --- the letter N as a thick stroke, filled with the horizontal gradient ---
    grad = hgrad(S, [CYAN, TEAL, VIOLET]).convert('RGBA')
    nmask = Image.new('L', (S, S), 0)
    nd = ImageDraw.Draw(nmask)
    w = int(S * 0.115)                      # stroke width
    x0, x1 = S * 0.295, S * 0.705           # stems
    yt, yb = S * 0.235, S * 0.665           # top / bottom of the N
    nd.line([(x0, yb), (x0, yt)], fill=255, width=w)
    nd.line([(x0, yt), (x1, yb)], fill=255, width=w)
    nd.line([(x1, yb), (x1, yt)], fill=255, width=w)
    for (cx, cy) in [(x0, yt), (x0, yb), (x1, yt), (x1, yb)]:
        nd.ellipse([cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2], fill=255)
    icon.paste(grad, (0, 0), nmask)

    # --- three keyboard dots under the N (cyan / teal / violet) ---
    d = ImageDraw.Draw(icon)
    dy = S * 0.815
    dr = S * 0.036
    for cx, col in [(S * 0.365, CYAN), (S * 0.5, TEAL), (S * 0.635, VIOLET)]:
        d.rounded_rectangle([cx - dr, dy - dr, cx + dr, dy + dr],
                            radius=dr * 0.55, fill=col + (255,))

    icon512 = icon.resize((512, 512), Image.LANCZOS)
    icon512.save('build/icon.png')
    icon.save('build/icon.ico', sizes=[(16, 16), (24, 24), (32, 32), (48, 48),
                                        (64, 64), (128, 128), (256, 256)])
    print('wrote build/icon.png (512x512) and build/icon.ico')


if __name__ == '__main__':
    main()
