#!/usr/bin/env python3
"""Finds faint logos that no text reader sees: a watermark sits in the same place in every photo, so averaging many photos
of the same size blurs the pictures away and leaves the logo. Averages a sample of each supplier (letters of the reference)
and, for the suppliers named in FULL, each home on its own. Usage: hidden_logos.py <data folder> <out folder> [FULL,...]"""
import collections, concurrent.futures as cf, io, json, os, random, re, sys, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageFilter
D, OUT, FULL = sys.argv[1], sys.argv[2], set((sys.argv[3] if len(sys.argv) > 3 else '').split(',')) - {''}
os.makedirs(OUT, exist_ok=True); random.seed(1)
L = json.load(open(f'{D}/listings-more.json')); S = json.load(open(f'{D}/source.json')); B = json.load(open(f'{D}/blocked-images.json'))
bad = set(B['logos']) | set(B['missing']) | set(B['branded'])
G = collections.defaultdict(list)
for l in L:
    r = l['refs'][0]; im = [u for u in S[r]['imgs'] if u not in bad]
    if im: G[re.match(r'[A-Za-z]+', r).group(0).upper()].append((r, im))
job = []
for g, hs in G.items():
    if g in FULL: job += [(g, r, u) for r, im in hs for u in im[:12]]
    else: job += [(g, r, u) for r, im in random.sample(hs, min(len(hs), 130)) for u in random.sample(im, min(len(im), 2 if len(hs) >= 60 else 6))]
def hp(j):
    g, r, u = j
    for _ in range(2):
        try:
            b = urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(u, safe=':/?&=%'), headers={'User-Agent': 'Mozilla/5.0 (Macintosh) Chrome/124'}), timeout=30).read()
            im = Image.open(io.BytesIO(b)).convert('L')
            if im.size[0] < 500: return j, None, None
            size = im.size
            if im.size[0] > 1200: im = im.resize((1200, round(im.size[1] * 1200 / im.size[0])), Image.LANCZOS)
            a = np.asarray(im, np.float32); d = a - np.asarray(im.filter(ImageFilter.GaussianBlur(8)), np.float32)
            s = np.asarray(Image.fromarray(np.clip(np.abs(d), 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(12)), np.float32) + 4
            return j, size, np.clip(d / s, -3, 3).astype(np.float16)
        except Exception: pass
    return j, None, None
tot, cnt, home = {}, collections.Counter(), collections.defaultdict(lambda: [0, 0]); fail = 0
with cf.ThreadPoolExecutor(12) as ex:
    for k in range(0, len(job), 240):
        for (g, r, u), size, m in ex.map(hp, job[k:k + 240]):
            if m is None: fail += 1; continue
            key = (g, m.shape); m = m.astype(np.float32)
            tot[key] = tot.get(key, 0) + m; cnt[key] += 1
            if g in FULL: h = home[(g, r, m.shape)]; h[0] = h[0] + m; h[1] += 1
print('photos', len(job), 'failed', fail)
for key, n in cnt.most_common():
    if n >= 20:
        z = tot[key] / n * np.sqrt(n)
        Image.fromarray((np.clip(z / 4 * 127 + 127, 0, 255)).astype('uint8')).save(f'{OUT}/{key[0]}_{key[1][1]}x{key[1][0]}_n{n}.jpg', quality=88)
        print(key[0], key[1], n, 'std %.2f' % z.std(), 'p99.9 %.2f' % np.percentile(np.abs(z), 99.9))
res = []
for (g, r, sh), (m, n) in home.items():
    y0, y1, x0, x1 = int(sh[0] * .40), int(sh[0] * .59), int(sh[1] * .34), int(sh[1] * .70)
    def c(dy=0, dx=0):
        t = (tot[(g, sh)] - m)[y0:y1, x0:x1]; a = m[y0 + dy:y1 + dy, x0 + dx:x1 + dx]
        return float(np.corrcoef(t.ravel(), a.ravel())[0, 1])
    if cnt[(g, sh)] - n < 50: continue
    off = [c(dy, dx) for dy in (-60, -30, 30, 60) for dx in (-90, -40, 40, 90)]
    res.append((round((c() - np.mean(off)) / (np.std(off) + 1e-6), 1), round(c(), 3), n, r))
json.dump(sorted(res, reverse=True), open(f'{OUT}/homes.json', 'w'))
print('homes scored', len(res), 'score>4:', sum(x[0] > 4 for x in res)); print(sorted(res, reverse=True))
