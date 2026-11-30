"""Cut gold pack shots out of their white studio background so they can float on navy.

Run with:  python -P tools/cutout.py <id> [<id> ...]
Reads img/p/<id>.webp (white background), writes img/cut/<id>.webp (RGBA).

Method (Pillow only):
  1. background candidates = low-saturation, light pixels;
  2. flood-fill them from the image border, so stones and highlights inside a piece are kept;
  3. inside that background region the studio shadow becomes a soft black shadow (alpha from darkness);
  4. a 2px band around the region is "un-mixed" from white so no white fringe shows on dark grounds.
"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter

SRC, DST = 'img/p', 'img/cut'
os.makedirs(DST, exist_ok=True)


def cut(pid, size=820):
    im = Image.open(f'{SRC}/{pid}.webp').convert('RGB')
    im.thumbnail((size, size))
    w, h = im.size
    hsv = im.convert('HSV')
    _, S, V = hsv.split()
    cand = Image.eval(S, lambda s: 255 if s < 40 else 0)
    bright = Image.eval(V, lambda v: 255 if v > 105 else 0)
    from PIL import ImageChops
    cand = ImageChops.multiply(cand, bright)
    # flood-fill from the border: connected background becomes 128

    px = cand.load()
    for x in range(0, w, 3):
        for y in (0, h - 1):
            if px[x, y] == 255:
                ImageDraw.floodfill(cand, (x, y), 128)
    for y in range(0, h, 3):
        for x in (0, w - 1):
            if px[x, y] == 255:
                ImageDraw.floodfill(cand, (x, y), 128)
    # enclosed holes (inside a bangle, ring or pendant): large, flat, white areas are background too;
    # small or textured light areas (stones, highlights) are kept
    from PIL import ImageStat
    for y in range(0, h, 3):
        for x in range(0, w, 3):
            if px[x, y] != 255:
                continue
            ImageDraw.floodfill(cand, (x, y), 77)
            m = cand.point(lambda v: 255 if v == 77 else 0)
            st = ImageStat.Stat(V, m)
            hole = (st.count[0] > 150 and st.stddev[0] < 16 and st.mean[0] > 212) or (st.count[0] > 1500 and st.mean[0] > 165)
            cand.paste(128 if hole else 200, (0, 0), m)
    region = cand.point(lambda v: 255 if v == 128 else 0)
    band = ImageChops.subtract(region.filter(ImageFilter.MaxFilter(5)), region)

    src = im.load(); R = region.load(); B = band.load(); Vp = V.load()
    out = Image.new('RGBA', (w, h))
    o = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b = src[x, y]
            if R[x, y]:
                # studio background / shadow: keep only its darkness, as a soft black shadow
                a = int(max(0, 238 - Vp[x, y]) * 1.25)
                o[x, y] = (0, 0, 0, min(150, a))
            elif B[x, y]:
                # anti-aliased edge: un-mix from white
                a = max(255 - r, 255 - g, 255 - b)
                if a <= 0:
                    o[x, y] = (0, 0, 0, 0)
                else:
                    f = 255 / a
                    o[x, y] = (int(max(0, min(255, 255 - (255 - r) * f))),
                               int(max(0, min(255, 255 - (255 - g) * f))),
                               int(max(0, min(255, 255 - (255 - b) * f))), a)
            else:
                o[x, y] = (r, g, b, 255)
    # trim to the piece plus a margin, kept square so pieces sit at one scale
    bbox = out.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox() or (0, 0, w, h)
    cx, cy = (bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2
    side = int(max(bbox[2] - bbox[0], bbox[3] - bbox[1]) * 1.12)
    box = (int(cx - side / 2), int(cy - side / 2), int(cx + side / 2), int(cy + side / 2))
    sq = Image.new('RGBA', (side, side))
    sq.paste(out.crop(box), (0, 0))
    sq.thumbnail((800, 800))
    sq.save(f'{DST}/{pid}.webp', quality=86)
    return sq


if __name__ == '__main__':
    for pid in sys.argv[1:]:
        cut(pid)
        print('cut', pid)
