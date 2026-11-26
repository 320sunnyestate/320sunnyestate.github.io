#!/usr/bin/env python3
"""Checks every new listing photo and blocks agency logo pictures and photos that no longer exist.

Run after fetch_sources.py and before merge.py:
    python3 check_images.py <data folder> [--first 16]
Needs Pillow (pip install pillow).

- data/images-checked.json remembers which photos were already checked (by a short code of their address),
  so each photo is downloaded only once, in a small size.
- data/blocked-images.json lists the blocked photos: "logos" (pictures that match a known agency logo),
  "branded" (another agency's name, website or watermark written in the photo) and "missing" (the agency's server answers "not found"). merge.py and build.js leave these out.
- To block another logo, add its picture code (dHash, 16 hex characters) to "logo_hashes".
"""
import concurrent.futures as cf, hashlib, io, json, os, re, shutil, subprocess, sys, time, urllib.error, urllib.request

from PIL import Image

DATA = sys.argv[1]
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36'
FIRST = int(sys.argv[sys.argv.index('--first') + 1]) if '--first' in sys.argv else 16  # only the first photos of each listing can appear on the site
LIMIT = 6  # how different a picture may be from a logo and still count as that logo (0 = identical)

blocked_path = f'{DATA}/blocked-images.json'
checked_path = f'{DATA}/images-checked.json'
blocked = json.load(open(blocked_path)) if os.path.exists(blocked_path) else {'logo_hashes': [], 'logos': [], 'missing': []}
checked = json.load(open(checked_path)) if os.path.exists(checked_path) else {}
logo_hashes = [int(h, 16) for h in blocked.get('logo_hashes', [])]
key = lambda u: hashlib.md5(u.encode()).hexdigest()[:16]

urls = []
if os.path.exists(f'{DATA}/raw-positiv.jsonl'):
    for line in open(f'{DATA}/raw-positiv.jsonl'):
        urls += (json.loads(line).get('images') or [])[:FIRST]
if os.path.exists(f'{DATA}/raw-terrasun.jsonl'):
    for line in open(f'{DATA}/raw-terrasun.jsonl'):
        urls += (json.loads(line).get('imgs') or [])[:FIRST]
if os.path.exists(f'{DATA}/source-manual.json'):
    for s in json.load(open(f'{DATA}/source-manual.json')).values():
        urls += (s.get('imgs') or [])[:FIRST]
todo = sorted({u for u in urls if key(u) not in checked})
print('photos', len(set(urls)), 'new to check', len(todo), flush=True)


def small(u):
    if 'terrasun-spain.com' in u and u.endswith('_xl.jpg'):
        return u[:-7] + '_sm.jpg'
    if 'metainmo' in u and u.endswith('-medium.jpg'):
        return u[:-11] + '-preview.jpg'
    return u


def fetch(u):
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=40).read()
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                return None
            time.sleep(2 * (i + 1))
        except Exception:
            time.sleep(2 * (i + 1))
    return b''


def dhash(b):
    g = Image.open(io.BytesIO(b)).convert('L').resize((9, 8), Image.BILINEAR)
    p = list(g.getdata())
    bits = ''.join('1' if p[r * 9 + c + 1] > p[r * 9 + c] else '0' for r in range(8) for c in range(8))
    return int(bits, 2)


# Agency or company branding written inside a photo (read with the free Tesseract text reader when it is installed).
BRAND = re.compile(r"(?i)real\s?estate|realestate|realty|inmobiliari|immobili|terra\s?sun|positiv|leader|asten|activanza|"
                   r"k\s?&\s?n\s?elite|grupo\s?arai|lamo\s?spain|yes!\s?mallorca|lion\s?real|lae\s?homes|property\s?hub|"
                   r"engel|v[öo]lkers|remax|re/max|century\s?21|tecnocasa|solvia|fotograf|photograph|gc\s?studio|decor\s?studio|"
                   r"www\.|https?:|[a-z0-9]\.(com|es|eu|net)\b|te\s?koop|for\s?sale|se\s?vende")
TESSERACT = shutil.which('tesseract')


def branded(u):
    if not TESSERACT:
        return False
    b = fetch(u)
    if not b:
        return False
    try:
        r = subprocess.run([TESSERACT, 'stdin', 'stdout', '--psm', '11'], input=b, capture_output=True, timeout=60)
        return bool(BRAND.search(r.stdout.decode('utf8', 'ignore')))
    except Exception:
        return False


def work(u):
    b = fetch(small(u))
    if b is None and small(u) != u:
        b = fetch(u)
    if b is None:
        return u, 'missing'
    if not b:
        return u, None  # network trouble: try again next time
    try:
        h = dhash(b)
    except Exception:
        return u, 'missing'
    if any(bin(h ^ L).count('1') <= LIMIT for L in logo_hashes):
        return u, 'logo'
    if branded(u):
        return u, 'branded'
    return u, '%016x' % h


logos, missing, brand = set(blocked.get('logos', [])), set(blocked.get('missing', [])), set(blocked.get('branded', []))
def save():
    blocked['logos'], blocked['missing'], blocked['branded'] = sorted(logos), sorted(missing), sorted(brand)
    json.dump(blocked, open(blocked_path, 'w'), indent=1)
    json.dump(checked, open(checked_path, 'w'), separators=(',', ':'))


with cf.ThreadPoolExecutor(16) as ex:
    for n, (u, r) in enumerate(ex.map(work, todo), 1):
        if n % 5000 == 0:
            save()
            print('checked', n, 'of', len(todo), flush=True)
        if r is None:
            continue
        checked[key(u)] = r
        if r == 'logo':
            logos.add(u)
        elif r == 'missing':
            missing.add(u)
        elif r == 'branded':
            brand.add(u)
save()
print('blocked logos', len(logos), 'missing', len(missing), flush=True)
