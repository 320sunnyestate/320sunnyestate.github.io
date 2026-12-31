#!/usr/bin/env python3
"""Downloads every listing from both agencies into data/raw-*.jsonl.
Run again at any time: Terrasun pages already read within --max-age days are kept.
Usage: python3 fetch_sources.py <data folder> [--max-age 7]"""
import concurrent.futures as cf, gzip, html, json, os, re, sys, threading, time, urllib.parse, urllib.request

DATA = sys.argv[1]
MAX_AGE = float(sys.argv[sys.argv.index('--max-age') + 1]) if '--max-age' in sys.argv else 7
WORKERS = int(sys.argv[sys.argv.index('--workers') + 1]) if '--workers' in sys.argv else 4
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36'


def get(url, tries=3):
    url = urllib.parse.quote(url, safe=":/?&=%#+,;@")  # some addresses contain non-Latin letters
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=45) as r:
                body = r.read()
                final = r.geturl()
                # A property the agency has taken down redirects to its general listings page: treat it as gone.
                if final.rstrip('/') != url.rstrip('/') and re.search(r'/(vlastyvosti|propiedades|properties)/?$', final):
                    return None
                return body
        except Exception as e:
            if getattr(e, 'code', 0) in (404, 410):
                return None
            if getattr(e, 'code', 0) in (301, 302) and 'infinite loop' in str(getattr(e, 'reason', '')):
                # Some Terrasun pages redirect to themselves; the full page is still in the redirect answer.
                body = e.read()
                if b'Ref:' in body:
                    return body
            time.sleep(2 * (i + 1))
    return b''


def positiv():
    out, url, count = [], 'https://services.positivhouse.com/api/properties/public/', None
    while url:
        d = json.loads(get(url))
        count = d['count']
        for x in d['results']:
            out.append({k: x.get(k) for k in ('slug', 'reference', 'title', 'price', 'town', 'province', 'property_type', 'bedrooms', 'bathrooms', 'built_area_m2', 'area', 'plot_area_m2', 'year_build', 'features', 'distances', 'new_build', 'off_plan', 'key_ready', 'price_freq')} | {'images': [i['image'] for i in x.get('property_images', [])]})
        url = d.get('next')
        time.sleep(.25)
    with open(f'{DATA}/raw-positiv.jsonl', 'w') as f:
        for x in out:
            f.write(json.dumps(x, ensure_ascii=False) + '\n')
    print('positiv', len(out), 'of', count, flush=True)


def text(t):
    t = re.sub(r'(?s)<(script|style|noscript)[^>]*>.*?</\1>', '', t)
    return [l.strip() for l in html.unescape(re.sub(r'<[^>]+>', '\n', t)).splitlines() if l.strip()]


def price_run(L, i):
    """The prices printed right after the reference. A reduced price shows the old one first and the new one last."""
    run, j = [], i + 2
    while j < len(L) and j < i + 8 and ('€' in L[j] or L[j] in ('Від', 'Desde')):
        if '€' in L[j]:
            run.append(L[j])
        j += 1
    return run[-1:] or [y for y in L[i:i + 12] if '€' in y][:1]


def parse_terrasun(url, raw):
    L = text(raw)
    if 'Ref:' not in L:
        return None
    i = L.index('Ref:')
    ov = [k for k, x in enumerate(L) if x == 'Огляд']
    o = ov[-1] if ov else i
    e = next((k for k in range(o, len(L)) if L[k] == 'Опис'), None)
    end = next((k for k in range(o, len(L)) if L[k] in ('Локація', 'Економіка', 'Фінанси')), len(L))
    seg = L[o:e if e else end]
    f = lambda k: seg[seg.index(k) + 1] if k in seg[:-1] else None
    pr = price_run(L, i)
    imgs = []
    for u in re.findall(r'/img/[^"\' ]+?_xl\.jpg', raw):
        u = 'https://terrasun-spain.com' + u
        if u not in imgs:
            imgs.append(u)
    desc = ' '.join(L[e + 1:end]) if e else ''
    return dict(url=url, ref=L[i + 1], type=L[i - 2], loc=L[i - 1], price=pr[0] if pr else None, **{'from': 'Від' in L[i:i + 12]}, beds=f('Спальні:'), baths=f('Ванні кімнати:'), area=f('Збудовано:'), plot=f('Ділянка:'), floor=f('Поверх:'), year=f('Рік будівництва:'), delivery=f('Дата введення в експлуатацію:'), beach=f('Відстань до пляжу:'), pool=f('Басейн:'), flags=sorted({l for l in L[i:e if e else end] if l in ('Заброньовано', 'Продано')}), feat=sorted(set(seg)), desc=desc[:1500], imgs=imgs[:20], seen=time.time())


ES_TYPE = {'villa': 'Вілла', 'apartamento': 'Апартаменти', 'bungalow': 'Бунгало', 'duplex': 'Дуплекс', 'dúplex': 'Дуплекс', 'parcela': 'Ділянка', 'adosado': 'Дуплекс'}
ES_FEAT = {'Aparcamiento privado: 1': 'Приватна парковка: 1', 'Cerca de la playa': 'Blisko plaży', 'Vistas al mar': 'Вид на море', 'Vistas a la montaña': 'Вид на гори', 'Terraza': 'Тераса', 'Ascensor': 'Ліфт', 'Aire acondicionado': 'Кондиціонер', 'Solárium': 'Солярій', 'Jardín': 'Сад', 'Sótano': 'Підвал', 'Trastero': 'Комора'}


def parse_es(url, raw):
    """Fallback for properties whose Ukrainian address is broken on the agency's site."""
    L = text(raw)
    starts = [k for k, x in enumerate(L) if x == 'Ref:']
    if not starts:
        return None
    i = starts[0]
    o = next((k for k in range(len(L)) if L[k] == 'Resumen' and k > 0 and L[k - 1] == L[i + 1]), None)
    if o is None:
        return None
    e = next((k for k in range(o + 1, len(L)) if L[k] == 'Descripción'), None)
    seg = L[o:e]
    f = lambda k: seg[seg.index(k) + 1] if k in seg[:-1] else None
    kind, state = [a.strip() for a in (L[i - 2].split('.') + [''])[:2]]
    pr = price_run(L, i)
    imgs = []
    for u in re.findall(r'/img/[^"\' ]+?_xl\.jpg', raw):
        u = 'https://terrasun-spain.com' + u
        if u not in imgs:
            imgs.append(u)
    feat = {ES_FEAT[x] for x in seg if x in ES_FEAT}
    return dict(url=url, ref=L[i + 1], type=f"{ES_TYPE.get(kind.lower(), kind)}. {'Новобудова' if 'nueva' in state.lower() else 'Перепродаж'}", loc=L[i - 1], price=pr[0] if pr else None, **{'from': 'Desde' in L[i:i + 12]}, beds=f('Habitaciones:'), baths=f('Baños:'), area=f('Construidos:'), plot=f('Parcela:'), floor=f('Planta:'), year=None, delivery=f('Fecha de entrega:'), beach=(f('Distancia a la playa:') or '').replace(' Mts.', ' м'), pool={'Privada': 'Приватний', 'Comunitaria': 'Загальний'}.get(f('Piscina:')), flags=sorted({'Заброньовано' if x == 'Reservado' else 'Продано' for x in seg if x in ('Reservado', 'Vendido')}), feat=sorted(feat), desc='', imgs=imgs[:20], seen=time.time())


NOT_LISTED = 'Not in the agency search'


def listed(ref):
    """Is this home in Terrasun's own search? Some homes are added overnight and taken out of the search the same day,
    while the sitemap and the page itself still show them. If the search does not answer properly, the home counts as listed."""
    b = get('https://terrasun-spain.com/es/propiedades/?rf=' + urllib.parse.quote(ref))
    t = b.decode('utf8', 'ignore') if b else ''
    return '/es/propiedad/' in t or 'searchHomeForm' not in t


def terrasun():
    xml = gzip.decompress(get('https://terrasun-spain.com/sitemap1.xml.gz')).decode()
    urls = [u for u in re.findall(r'<loc>([^<]+)</loc>', xml) if '/ua/mayno/' in u]
    print('terrasun urls', len(urls), flush=True)
    path = f'{DATA}/raw-terrasun.jsonl'
    have = {}
    if os.path.exists(path):
        for line in open(path):
            try:
                x = json.loads(line)
                have[x['url']] = x
            except ValueError:
                pass
    fresh = {u: have[u] for u in urls if u in have and time.time() - have[u]['seen'] < MAX_AGE * 86400}
    todo = [u for u in urls if u not in fresh]
    known = {x['ref'] for x in have.values() if NOT_LISTED not in x['flags']}
    print('kept', len(fresh), 'to read', len(todo), flush=True)
    lock = threading.Lock()
    done = [0, 0]
    with open(path, 'w') as f:
        for x in fresh.values():
            f.write(json.dumps(x, ensure_ascii=False) + '\n')
        f.flush()

        def work(u):
            b = get(u)
            time.sleep(.15)
            try:
                d = parse_terrasun(u, b.decode('utf8', 'ignore')) if b else None
            except (IndexError, ValueError):
                d = None
            if not d:
                pid = u.split('/ua/mayno/')[1].split('/')[0]
                b2 = get(f'https://terrasun-spain.com/es/propiedad/{pid}/')
                try:
                    d = parse_es(u, b2.decode('utf8', 'ignore')) if b2 else None
                except (IndexError, ValueError):
                    d = None
            if d and have and d['ref'] not in known and not listed(d['ref']):
                d['flags'] = d['flags'] + [NOT_LISTED]
                print('not in the agency search, not shown:', d['ref'], flush=True)
            with lock:
                done[0] += 1
                if d:
                    f.write(json.dumps(d, ensure_ascii=False) + '\n')
                    f.flush()
                else:
                    done[1] += 1
                if done[0] % 200 == 0:
                    print('read', done[0], 'of', len(todo), 'empty', done[1], flush=True)

        with cf.ThreadPoolExecutor(WORKERS) as ex:
            list(ex.map(work, todo))
    print('terrasun done', done, flush=True)


def manual():
    """The properties added by hand from other websites (data/source-manual.json): any whose page is gone
    is moved to data/withdrawn-manual.json, so it is no longer shown."""
    p, w = f'{DATA}/source-manual.json', f'{DATA}/withdrawn-manual.json'
    if not os.path.exists(p):
        return
    m = json.load(open(p))
    gone = json.load(open(w)) if os.path.exists(w) else {}
    for ref, v in list(m.items()):
        if get(v['url']) is None:
            gone[ref] = dict(m.pop(ref), withdrawn=time.strftime('%Y-%m-%d') + ': page no longer listed by the agency')
            print('withdrawn by its agency:', ref, flush=True)
    json.dump(m, open(p, 'w'), ensure_ascii=False, indent=1)
    json.dump(gone, open(w, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    if '--terrasun-only' not in sys.argv:
        positiv()
    terrasun()
    manual()
