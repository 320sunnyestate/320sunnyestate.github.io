"""One-off: read faint and slanted writing in photos (strong contrast, tilted 0 and 40 degrees each way).
Usage: python3 read.py to-read.txt results.jsonl   (needs Pillow and the tesseract program)"""
import concurrent.futures as F, io, json, subprocess, sys, urllib.request
from PIL import Image, ImageEnhance, ImageOps

def ocr(im):
    b = io.BytesIO(); im.save(b, 'PNG')
    r = subprocess.run(['tesseract', 'stdin', 'stdout', '--psm', '11'], input=b.getvalue(), capture_output=True)
    return ' | '.join(x.strip() for x in r.stdout.decode('utf8', 'ignore').splitlines() if len(x.strip()) > 2)

def one(u):
    for _ in range(3):
        try:
            d = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Macintosh) Chrome/124'}), timeout=60).read()
            break
        except Exception:
            d = None
    if not d:
        return {'u': u, 'e': 'download'}
    try:
        im = Image.open(io.BytesIO(d)).convert('L'); im.thumbnail((1600, 1600))
    except Exception:
        return {'u': u, 'e': 'decode'}
    im = ImageEnhance.Contrast(im).enhance(2.2)
    t = {}
    for a in (0, 40, -40):
        x = im.rotate(a, expand=True, fillcolor=128) if a else im
        s = ocr(x) + ' | ' + ocr(ImageOps.invert(x))   # light and dark writing
        if s.strip(' |'):
            t[str(a)] = s
    return {'u': u, 't': t}

urls = [l.strip() for l in open(sys.argv[1]) if l.strip()]
shard, of = int(sys.argv[3]), int(sys.argv[4])
urls = urls[shard::of]
with open(sys.argv[2], 'w') as out, F.ThreadPoolExecutor(4) as ex:
    for r in ex.map(one, urls):
        out.write(json.dumps(r, ensure_ascii=False) + '\n'); out.flush()
