#!/usr/bin/env python3
"""Turns the raw downloads into site data, in four languages, with duplicates removed.
Reads data/raw-positiv.jsonl and data/raw-terrasun.jsonl.
Writes data/listings-more.json, data/source.json, data/towns-more.json and data/merge-report.json.
Titles and descriptions use only the agencies' own fields. Run after fetch_sources.py.
Usage: python3 merge.py <data folder> [sitemap file]"""
import collections, datetime, gzip, hashlib, json, os, re, shutil, sys, unicodedata, urllib.request

DATA = sys.argv[1]
NODE = shutil.which('node') or os.path.expanduser('~/.local/node/bin/node')
UA = 'Mozilla/5.0 (Macintosh) Chrome/124'
NORTH = 'altea albir alfas-del-pi l-alfas-del-pi benidorm benissa benitachell calpe denia javea xabia javea-xabia finestrat la-nucia moraira polop villajoyosa teulada gata-de-gorgos pedreguer el-verger verger ondara orba lliber jalon relleu callosa-de-ensarria sella penaguila alcalali parcent tarbena cumbre-del-sol els-poblets beniarbeig benidoleig murla senija tormos sanet-y-negrals benimeli pego adsubia vall-de-laguar castell-de-castells bolulla guadalest confrides'.split()
CENTRE = 'alicante alacant san-juan san-juan-de-alicante sant-joan-d-alacant el-campello campello mutxamel muchamiel gran-alacant santa-pola elche elx aspe monforte-del-cid novelda castalla busot agost ibi villena elda monovar pinoso san-vicente-del-raspeig tibi onil petrer sax'.split()
PROVINCE = {'alicante': None, 'malaga': 'cds', 'granada': 'cds', 'cadiz': 'cds', 'costa-del-sol': 'cds', 'san-roque': 'cds', 'murcia': 'cca', 'almeria': 'alm', 'costa-almeria': 'alm', 'valencia': 'val', 'castellon': 'val', 'madrid': 'mad', 'barcelona': 'bcn', 'girona': 'bcn', 'tarragona': 'bcn', 'mallorca': 'mal', 'baleares': 'mal', 'islas-baleares': 'mal', 'tenerife': 'tfe', 'santa-cruz-de-tenerife': 'tfe', 'las-palmas': 'tfe'}
TYPE_P = [(r'^(ground|apart|apartment)', 'apartment'), (r'^penth', 'penthouse'), (r'^(villa|detached)', 'villa'), (r'^(house|country|rustic|village)', 'house'), (r'^(terraced|town|adosado|semi)', 'townhouse'), (r'^bungalow', 'bungalow'), (r'^duplex', 'duplex'), (r'^stud', 'studio')]
TYPE_T = {'апартаменти': 'apartment', 'вілла': 'villa', 'дуплекс': 'duplex', 'бунгало': 'bungalow', 'пентхаус': 'penthouse', 'таунхаус': 'townhouse', 'будинок': 'house', 'ділянка': 'plot', 'земля': 'plot', 'komercyjna': 'commercial', 'комерційна': 'commercial', 'комерція': 'commercial', 'студія': 'studio', 'гараж': 'garage', 'заміський будинок': 'house', 'офіс': 'commercial', 'будівля': 'commercial', 'склад': 'commercial', 'готель': 'commercial'}
FP = {'private-pool': 'privpool', 'community-pool': 'pool', 'sea-view': 'sea', 'sea-views': 'sea', 'mountain-views': 'mountain', 'terrace': 'terrace', 'garden': 'garden', 'solarium': 'solarium', 'elevator': 'lift', 'lift': 'lift', 'air-conditioning': 'ac', 'Air_Conditioning': 'ac', 'garage': 'parking', 'private-parking': 'parking', 'underground-parking': 'parking', 'storage-room': 'storage', 'storage': 'storage', 'gym': 'gym', 'spa': 'spa', 'golf-course': 'golf', 'furniture': 'furnished', 'security': 'security', 'gated': 'gated', 'basements': 'basement', 'bbq': 'bbq', 'solar-energy': 'solar', 'padel-court': 'padel', 'pets-allowed': 'pets'}
FT = {'Вид на море': 'sea', 'Вид на гори': 'mountain', 'Гірські краєвиди': 'mountain', 'Тераса': 'terrace', 'Сад': 'garden', 'Солярій': 'solarium', 'Ліфт': 'lift', 'Ліфт/підйомник': 'lift', 'Кондиціонер': 'ac', 'Кондиціонер: Так': 'ac', 'Тренажерний зал': 'gym', 'Поруч з гольфом': 'golf', 'Закритий комплекс': 'gated', 'Підвал': 'basement', 'Комора': 'storage', 'Blisko plaży': 'beach', 'Перший рядок': 'frontline'}
ORDER = ['frontline', 'privpool', 'sea', 'pool', 'beach', 'mountain', 'garden', 'solarium', 'terrace', 'golf', 'spa', 'gym', 'padel', 'parking', 'lift', 'ac', 'storage', 'basement', 'furnished', 'gated', 'solar', 'bbq', 'security', 'pets']
LABEL = {
    'en': {'frontline': 'a front-line beach location', 'privpool': 'a private pool', 'sea': 'sea views', 'pool': 'a communal pool', 'beach': 'the beach nearby', 'mountain': 'mountain views', 'garden': 'a garden', 'solarium': 'a solarium', 'terrace': 'a terrace', 'golf': 'golf nearby', 'spa': 'a spa', 'gym': 'a gym', 'padel': 'a padel court', 'parking': 'parking', 'lift': 'a lift', 'ac': 'air conditioning', 'storage': 'a storage room', 'basement': 'a basement', 'furnished': 'furniture', 'gated': 'a gated complex', 'solar': 'solar energy', 'bbq': 'a barbecue', 'security': 'security', 'pets': 'pets allowed', 'tourist': 'a tourist rental licence'},
    'es': {'frontline': 'primera línea de playa', 'privpool': 'piscina privada', 'sea': 'vistas al mar', 'pool': 'piscina comunitaria', 'beach': 'playa cercana', 'mountain': 'vistas a la montaña', 'garden': 'jardín', 'solarium': 'solárium', 'terrace': 'terraza', 'golf': 'golf cercano', 'spa': 'spa', 'gym': 'gimnasio', 'padel': 'pista de pádel', 'parking': 'parking', 'lift': 'ascensor', 'ac': 'aire acondicionado', 'storage': 'trastero', 'basement': 'sótano', 'furnished': 'muebles', 'gated': 'urbanización cerrada', 'solar': 'energía solar', 'bbq': 'barbacoa', 'security': 'seguridad', 'pets': 'se admiten mascotas', 'tourist': 'licencia turística'},
    'uk': {'frontline': 'перша лінія моря', 'privpool': 'приватний басейн', 'sea': 'вид на море', 'pool': 'спільний басейн', 'beach': 'пляж поруч', 'mountain': 'вид на гори', 'garden': 'сад', 'solarium': 'солярій', 'terrace': 'тераса', 'golf': 'гольф поруч', 'spa': 'спа', 'gym': 'спортзал', 'padel': 'корт для паделу', 'parking': 'паркінг', 'lift': 'ліфт', 'ac': 'кондиціонер', 'storage': 'комора', 'basement': 'підвал', 'furnished': 'меблі', 'gated': 'закритий комплекс', 'solar': 'сонячна енергія', 'bbq': 'барбекю', 'security': 'охорона', 'pets': 'можна з тваринами', 'tourist': 'туристична ліцензія'},
    'ru': {'frontline': 'первая линия моря', 'privpool': 'частный бассейн', 'sea': 'вид на море', 'pool': 'общий бассейн', 'beach': 'пляж рядом', 'mountain': 'вид на горы', 'garden': 'сад', 'solarium': 'солярий', 'terrace': 'терраса', 'golf': 'гольф рядом', 'spa': 'спа', 'gym': 'спортзал', 'padel': 'корт для падела', 'parking': 'паркинг', 'lift': 'лифт', 'ac': 'кондиционер', 'storage': 'кладовая', 'basement': 'подвал', 'furnished': 'мебель', 'gated': 'закрытый комплекс', 'solar': 'солнечная энергия', 'bbq': 'барбекю', 'security': 'охрана', 'pets': 'можно с животными', 'tourist': 'туристическая лицензия'},
}
# noun, gender for each language; en noun only
NOUN = {
    'villa': ('villa', ('villa', 'f'), ('вілла', 'f'), ('вилла', 'f')), 'house': ('house', ('casa', 'f'), ('будинок', 'm'), ('дом', 'm')),
    'apartment': ('apartment', ('apartamento', 'm'), ('квартира', 'f'), ('квартира', 'f')), 'penthouse': ('penthouse', ('ático', 'm'), ('пентхаус', 'm'), ('пентхаус', 'm')),
    'townhouse': ('townhouse', ('adosado', 'm'), ('таунхаус', 'm'), ('таунхаус', 'm')), 'bungalow': ('bungalow', ('bungalow', 'm'), ('бунгало', 'n'), ('бунгало', 'n')),
    'duplex': ('duplex', ('dúplex', 'm'), ('дуплекс', 'm'), ('дуплекс', 'm')), 'studio': ('studio', ('estudio', 'm'), ('студія', 'f'), ('студия', 'f')),
    'plot': ('plot', ('parcela', 'f'), ('ділянка', 'f'), ('участок', 'm')), 'commercial': ('commercial property', ('local comercial', 'm'), ('комерційна нерухомість', 'f'), ('коммерческая недвижимость', 'f')),
    'garage': ('garage', ('garaje', 'm'), ('гараж', 'm'), ('гараж', 'm')),
}
CYR_TOWN = {'Естепона': 'Estepona', 'Оріуела Коста': 'Orihuela Costa', 'Пальма-де-Майорка': 'Palma de Mallorca', 'Барселона': 'Barcelona', 'Льорет-де-Мар': 'Lloret de Mar', 'Кастельон-де-ла-Плана': 'Castellón de la Plana', 'Албал': 'Albal', 'Бадалона': 'Badalona', 'Віланова-і-ла-Желтру': 'Vilanova i la Geltrú', 'Гава': 'Gavà', 'Есплугес-де-Льобрегат': 'Esplugues de Llobregat', 'Кубельєс': 'Cubelles', 'Оспіталет-де-Льобрегат': "L'Hospitalet de Llobregat", 'Премія-де-Дальт': 'Premià de Dalt', 'Сабадель': 'Sabadell', 'Ситжес': 'Sitges', 'Тайа': 'Teià'}
CYR_PROV = {'Майорка': 'Mallorca', 'Барселона': 'Barcelona', 'Валенсія': 'Valencia'}
TOWN_NAMES = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'town-names.json')))
# Corrected Ukrainian and Russian spellings are kept with the town descriptions and win over the automatic ones.
_tp = f'{DATA}/town-pages.json'
PAGE_NAMES = {t['key']: t.get('name') or {} for t in json.load(open(_tp, encoding='utf8'))} if os.path.exists(_tp) else {}
# Places the agencies file under the wrong province: their real region on the website.
TOWN_REGION = {'las-ledas': 'oth', 'formentera': 'oth', 'monachil': 'oth', 'beniel': 'cca', 'calasparra': 'cca', 'santiago-de-la-ribera': 'cca', 'san-anton': 'alc', 'madrid': 'mad'}


def saved(name, default):
    p = f'{DATA}/{name}'
    return json.load(open(p, encoding='utf8')) if os.path.exists(p) else default


# A home keeps the web address it already has, even if the agency later calls it a bungalow instead of an apartment:
# Google and people who saved the link would otherwise find "Page not found".
ADDRESS = {r: l['slug'] for l in saved('listings-more.json', []) for r in l['refs']}
# Addresses no longer in use, with the home they belonged to. build.js sends them on if that home is still for sale.
OLD_ADDRESS = saved('old-addresses.json', {})
# The day each home last really changed, for the sitemap: {ref: [fingerprint, day]}
PAGE_DATES = saved('page-dates.json', {})


def slug(s):
    s = unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def num(s):
    m = re.search(r'\d+', re.sub(r'[.,\s](?=\d{3})', '', str(s or '')).replace('\xa0', ''))
    return int(m.group()) if m else None


def cyr(name, uk):
    """Spanish place name written in Cyrillic, for towns without a known spelling."""
    out = []
    for w in re.split(r'([ \-])', unicodedata.normalize('NFC', name)):
        if w in (' ', '-'):
            out.append('-')
            continue
        small = {'de': 'де', 'del': 'дель', 'la': 'ла', 'las': 'лас', 'los': 'лос', 'el': 'ель' if uk else 'эль', 'i': 'і' if uk else 'и', 'y': 'і' if uk else 'и'}.get(w.lower())
        if small:
            out.append(small)
            continue
        s = w.lower().replace('ñ', 'нь').replace('á', 'a').replace('é', 'e').replace('í', 'i').replace('ó', 'o').replace('ú', 'u').replace('à', 'a').replace('è', 'e').replace('ò', 'o').replace('ç', 'c').replace("'", '').replace('’', '')
        for a, b in (('que', 'ке'), ('qui', 'кі' if uk else 'ки'), ('gue', 'ге'), ('gui', 'гі' if uk else 'ги'), ('ll', 'ль'), ('ch', 'ч'), ('ge', 'хе'), ('gi', 'хі' if uk else 'хи'), ('ce', 'се'), ('ci', 'сі' if uk else 'си'), ('j', 'х'), ('h', ''), ('c', 'к'), ('z', 'с'), ('v', 'в'), ('b', 'б'), ('d', 'д'), ('f', 'ф'), ('g', 'г'), ('k', 'к'), ('l', 'л'), ('m', 'м'), ('n', 'н'), ('p', 'п'), ('q', 'к'), ('r', 'р'), ('s', 'с'), ('t', 'т'), ('w', 'в'), ('x', 'кс')):
            s = s.replace(a, b)
        s = re.sub(r'y$', 'й', s).replace('y', 'й')
        if uk:
            s = s.replace('ia', 'ія').replace('i', 'і').replace('a', 'а').replace('e', 'е').replace('o', 'о').replace('u', 'у')
        else:
            s = re.sub(r'^e', 'э', s)
            s = re.sub(r'(?<=[aiouаеиоу])e', 'э', s).replace('ia', 'ия').replace('i', 'и').replace('a', 'а').replace('e', 'е').replace('o', 'о').replace('u', 'у')
        out.append(s[:1].upper() + s[1:])
    r = ''.join(out)
    return r[:1].upper() + r[1:]


def town_cyr(name):
    k = TOWN_NAMES.get(name) or {}
    p = PAGE_NAMES.get(name) or {}
    return p.get('uk') or k.get('uk') or cyr(name, True), p.get('ru') or k.get('ru') or cyr(name, False)


def ungarble(name):
    """Terrasun's sitemap sometimes glues two letters into one Chinese character ('Icod' arrives as '捉摯'): take them apart again."""
    if not re.search('[\u3400-\u9fff]', name):
        return name
    for enc in ('utf-16-le', 'utf-16-be'):
        s = name.encode(enc, 'ignore').decode('latin-1')
        if re.fullmatch(r"[A-Z][a-z]+([ '-][A-Za-z]+)*", s):
            return s
    return name


def region(prov, town):
    p = slug(prov)
    t = slug(town)
    if t in TOWN_REGION:
        return TOWN_REGION[t]
    if p == 'alicante':
        return 'cbn' if t in NORTH else 'alc' if t in CENTRE else 'cbs'
    return PROVINCE.get(p) or ('cds' if t == 'san-roque' else 'oth')


def plural(x, one, few, many):
    a, b = x % 10, x % 100
    return one if a == 1 and b != 11 else few if 2 <= a <= 4 and not 12 <= b <= 14 else many


def join_en(xs):
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]


def text(x):
    kind, status, town, beds, baths, area, plot, feats, beach = x['kind'], x['status'], x['town'], x['beds'], x['baths'], x['area'], x['plot'], x['feats'], x['beach']
    en_n, (es_n, es_g), (uk_n, uk_g), (ru_n, ru_g) = NOUN[kind]
    uk_t, ru_t = town_cyr(town)
    nb = 'new' == status
    lead = next((k for k in ('privpool', 'sea', 'pool') if k in feats), None) if kind not in ('plot', 'garage', 'commercial') else None
    room = beds and kind not in ('plot', 'garage', 'commercial')
    es_new = {'m': 'nuevo', 'f': 'nueva'}[es_g]
    uk_new = {'m': 'Новий', 'f': 'Нова', 'n': 'Нове'}[uk_g]
    ru_new = {'m': 'Новый', 'f': 'Новая', 'n': 'Новое'}[ru_g]
    uk_head = f'{uk_new} {uk_n}' if nb else f'{uk_n[0].upper() + uk_n[1:]} на вторинному ринку'
    ru_head = f'{ru_new} {ru_n}' if nb else f'{ru_n[0].upper() + ru_n[1:]} на вторичном рынке'
    if kind in ('plot', 'garage', 'commercial'):
        uk_head, ru_head = uk_n[0].upper() + uk_n[1:], ru_n[0].upper() + ru_n[1:]
    en_with = {'privpool': ' with private pool', 'sea': ' with sea views', 'pool': ' with communal pool', None: ''}[lead]
    es_with = {'privpool': ' con piscina privada', 'sea': ' con vistas al mar', 'pool': ' con piscina comunitaria', None: ''}[lead]
    if kind in ('plot', 'garage', 'commercial'):
        size = area or plot
        t = {'en': f"{en_n[0].upper() + en_n[1:]}{f' of {size:,} m²' if size else ''} in {town}", 'es': f"{es_n[0].upper() + es_n[1:]}{f' de {size} m²' if size else ''} en {town}", 'uk': f"{uk_head}{f' {size} м²' if size else ''}, {uk_t}", 'ru': f"{ru_head}{f' {size} м²' if size else ''}, {ru_t}"}
    elif room:
        t = {'en': f"{'New' if nb else 'Resale'} {beds}-bedroom {en_n}{en_with} in {town}",
             'es': f"{es_n[0].upper() + es_n[1:]}{' ' + es_new if nb else ' de segunda mano'} de {beds} {'dormitorio' if beds == 1 else 'dormitorios'}{es_with} en {town}",
             'uk': f"{uk_head} з {beds} {'спальнею' if beds == 1 else 'спальнями'}{dict(privpool=' та приватним басейном', sea=' та видом на море', pool=' та спільним басейном').get(lead, '')}, {uk_t}",
             'ru': f"{ru_head} с {beds} {'спальней' if beds == 1 else 'спальнями'}{dict(privpool=' и частным бассейном', sea=' и видом на море', pool=' и общим бассейном').get(lead, '')}, {ru_t}"}
    else:
        t = {'en': f"{'New' if nb else 'Resale'} {en_n}{en_with} in {town}", 'es': f"{es_n[0].upper() + es_n[1:]}{' ' + es_new if nb else ' de segunda mano'}{es_with} en {town}", 'uk': f"{uk_head}, {uk_t}", 'ru': f"{ru_head}, {ru_t}"}
    en_p = [f'{beds} {"bedroom" if beds == 1 else "bedrooms"}'] if room else []
    es_p = [f'{beds} {"dormitorio" if beds == 1 else "dormitorios"}'] if room else []
    uk_p = [f'{beds} {plural(beds, "спальня", "спальні", "спалень")}'] if room else []
    ru_p = [f'{beds} {plural(beds, "спальня", "спальни", "спален")}'] if room else []
    if baths:
        en_p.append(f'{baths} {"bathroom" if baths == 1 else "bathrooms"}')
        es_p.append(f'{baths} {"baño" if baths == 1 else "baños"}')
        uk_p.append(f'{baths} {plural(baths, "ванна кімната", "ванні кімнати", "ванних кімнат")}')
        ru_p.append(f'{baths} {plural(baths, "ванная комната", "ванные комнаты", "ванных комнат")}')
    if area:
        en_p.append(f'{area} m² of built area')
        es_p.append(f'{area} m² construidos')
        uk_p.append(f'площа {area} м²')
        ru_p.append(f'площадь {area} м²')
    if plot:
        en_p.append(f'a {plot} m² plot')
        es_p.append(f'parcela de {plot} m²')
        uk_p.append(f'ділянка {plot} м²')
        ru_p.append(f'участок {plot} м²')
    lab = 'A new-build' if nb and kind not in ('plot', 'garage', 'commercial') else 'A resale' if kind not in ('plot', 'garage', 'commercial') else 'A'
    d = {'en': f"{lab} {en_n} in {town}" + (': ' + join_en(en_p) + '.' if en_p else '.'),
         'es': f"{es_n[0].upper() + es_n[1:]}" + ('' if kind in ('plot', 'garage', 'commercial') else ' de obra nueva' if nb else ' de segunda mano') + f" en {town}" + (': ' + ', '.join(es_p) + '.' if es_p else '.'),
         'uk': f"{uk_head} ({uk_t})" + (': ' + ', '.join(uk_p) + '.' if uk_p else '.'),
         'ru': f"{ru_head} ({ru_t})" + (': ' + ', '.join(ru_p) + '.' if ru_p else '.')}
    show = [k for k in feats if k != 'beach'][:7]
    if show:
        d['en'] += ' It offers ' + join_en([LABEL['en'][k] for k in show]) + '.'
        es = [LABEL['es'][k] for k in show]
        d['es'] += ' Incluye ' + (es[0] if len(es) == 1 else ', '.join(es[:-1]) + ' y ' + es[-1]) + '.'
        d['uk'] += ' Серед переваг: ' + ', '.join(LABEL['uk'][k] for k in show) + '.'
        d['ru'] += ' Среди преимуществ: ' + ', '.join(LABEL['ru'][k] for k in show) + '.'
    if beach:
        d['en'] += f' The beach is about {beach} m away.'
        d['es'] += f' La playa está a unos {beach} m.'
        d['uk'] += f' До пляжу близько {beach} м.'
        d['ru'] += f' До пляжа около {beach} м.'
    d['en'] += ' Ask Nataliya for the full details and a viewing.'
    d['es'] += ' Pide a Nataliya todos los detalles y una visita.'
    d['uk'] += ' Запитайте в Наталії всі деталі та запишіться на перегляд.'
    d['ru'] += ' Спросите у Натальи все детали и запишитесь на просмотр.'
    return t, d


# Homes without a photo we may show get this mark; build.js shows a "Photos on request" picture for them.
REQUEST = 'photos-on-request'
rep = collections.Counter()
items = []
for line in open(f'{DATA}/raw-positiv.jsonl'):
    x = json.loads(line)
    pt = (x['property_type'] or '').lower()
    kind = next((k for r, k in TYPE_P if re.match(r, pt)), None)
    if not kind:
        tl = (x['title'] or '').lower()
        kind = 'villa' if 'villa' in tl else 'townhouse' if 'adosado' in tl else 'bungalow' if 'bungalow' in tl else 'penthouse' if 'tico' in tl else 'apartment'
    f = {FP[k] for k, v in (x['features'] or {}).items() if v and k in FP}
    if 'privpool' in f:
        f.discard('pool')
    dist = x['distances'] or {}
    beach = dist.get('beach') or dist.get('distance_to_beach_m')
    beach = int(beach) if isinstance(beach, (int, float)) and 0 < beach <= 5000 else None
    x['images'] = x['images'] or [REQUEST]
    if not float(x['price'] or 0):
        rep['positiv: no price'] += 1
        continue
    if x['price_freq'] not in ('sale', ''):
        rep['positiv: not for sale'] += 1
        continue
    items.append(dict(src='p', ref=x['reference'], url=f"https://www.positivhouse.com/propiedades/{x['slug']}?lang=es", slug=x['slug'], town=x['town'], prov=x['province'], kind=kind, status='new' if x['new_build'] else 'resale', price=int(float(x['price'])), beds=x['bedrooms'] or None, baths=x['bathrooms'] or None, area=int(x['built_area_m2'] or x['area'] or 0) or None, plot=int(x['plot_area_m2'] or 0) or None, feats=f, beach=beach, imgs=x['images'][:12], pimgs=x['images'][:16], delivery=None, frm=False))

sm = next((a for a in sys.argv[2:] if not a.startswith('--')), None)
xml = open(sm).read() if sm else gzip.decompress(urllib.request.urlopen(urllib.request.Request('https://terrasun-spain.com/sitemap1.xml.gz', headers={'User-Agent': UA})).read()).decode()
es = dict(re.findall(r'<loc>https://terrasun-spain\.com/es/propiedad/(\d+)/([^<]+)</loc>', xml))
known = {slug(k): k for k in TOWN_NAMES}
seen_refs = set()
for line in open(f'{DATA}/raw-terrasun.jsonl'):
    try:
        x = json.loads(line)
    except ValueError:
        continue
    if x['ref'] in seen_refs:
        rep['terrasun: same ref twice'] += 1
        continue
    seen_refs.add(x['ref'])
    tp = (x['type'] or '').split('.')
    kindw = tp[0].strip().lower()
    state = tp[-1].strip().lower() if len(tp) > 1 else ''
    if 'оренд' in state or 'оренд' in kindw or '/міс' in (x['price'] or ''):
        rep['terrasun: long-term rental (not for sale)'] += 1
        continue
    kind = TYPE_T.get(kindw)
    if not kind:
        rep[f'terrasun: unknown type {kindw}'] += 1
        kind = 'commercial'
    if x['flags']:
        rep['terrasun: reserved or sold'] += 1
        continue
    x['imgs'] = x['imgs'] or [REQUEST]
    if not tp[0].strip() and len(tp) < 2 or x['type'] == 'Найдорожчі':
        rep['terrasun: page without a property'] += 1
        continue
    price = num(x['price'])
    if not price:
        rep['terrasun: price on request'] += 1
        continue
    pid = x['url'].split('/ua/mayno/')[1].split('/')[0]
    path = es.get(pid, '').strip('/').split('/')
    loc = x['loc'].split('.')
    town, prov = loc[0].strip(), loc[-1].strip()
    prov = CYR_PROV.get(prov, prov)
    town = CYR_TOWN.get(town, town)
    if re.search('[а-яіїє]', town.lower()) or not town:
        guess = path[4] if len(path) > 4 else ''
        town = known.get(guess) or ungarble(guess).replace('-', ' ').title() or prov
    m0 = re.search(r'\(([^)]+)\)', town)
    town = m0.group(1).strip() if m0 else town
    feat = set(x['feat'])
    f = {FT[k] for k in feat if k in FT}
    if x.get('pool') == 'Загальний':
        f.add('pool')
    if x.get('pool') == 'Приватний':
        f.add('privpool')
        f.discard('pool')
    if 'Приватна парковка: 1' in feat or any(k.startswith('Кількість паркувальних місць') for k in feat):
        f.add('parking')
    d = x.get('desc', '').lower()
    if re.search(r'(?<!кухня )(?<!кухня, )(повністю )мебльован|меблі включ', d):
        f.add('furnished')
    if 'Ліцензована туристична нерухомість' in feat:
        f.add('tourist')
    b = x.get('beach') or ''
    beach = num(b) if 'хв' not in b and 0 < (num(b) or 0) <= 5000 else None
    delivery = None
    m = re.fullmatch(r'\d\d-(\d\d)-(\d{4})', x.get('delivery') or '')
    if m:
        delivery = f'{m.group(2)}-{m.group(1)}'
    status = 'new' if 'новобуд' in state else 'resale'
    sl = slug(f"{kind}-{town}-{x['ref']}")
    items.append(dict(src='t', ref=x['ref'], url=x['url'], slug=sl, town=town, prov=prov, kind=kind, status=status, price=price, beds=num(x.get('beds')), baths=num(x.get('baths')), area=num(x.get('area')), plot=num(x.get('plot')), feats=f, beach=beach, imgs=x['imgs'][:12], pimgs=x['imgs'][:16], delivery=delivery, frm=bool(x.get('from'))))

# One spelling per town: prefer the accented form used most often.
variants = collections.defaultdict(collections.Counter)
for i in items:
    variants[slug(i['town'])][i['town']] += 1
best = {k: max(v, key=lambda n: (n != n.title() or not n.isascii(), v[n])) for k, v in variants.items()}
for i in items:
    i['town'] = best[slug(i['town'])]

# One spelling per town: the agencies write some towns in two ways, which split them in the town list and the search.
SAME_TOWN = {'Jávea Xàbia': 'Jávea', 'Xàbia': 'Jávea', 'Javea': 'Jávea', 'Xabia': 'Jávea', 'Moraira_Teulada': 'Moraira',
             'torrelamata la mata': 'La Mata', 'Torrelamata': 'La Mata', 'San Juan Alicante': 'San Juan de Alicante',
             'La Villajoyosa': 'Villajoyosa', 'La Manga del Mar Menor': 'La Manga', 'Cala Dór': "Cala d'Or", 'Cala Dor': "Cala d'Or",
             'Palam': 'Palamós', 'Barcelona Province': 'Barcelona'}
SAME_TOWN_ALICANTE = {'San Juan': 'San Juan de Alicante'}
SAME_TOWN_TENERIFE = {'Parque la Reina': 'Parque de la Reina', 'Icod': 'Icod de los Vinos'}
DESCRIBED = {t['key'] for t in saved('town-pages.json', [])}


def tidy_town(name, prov):
    name = SAME_TOWN.get(name, name)
    if slug(prov) == 'alicante':
        name = SAME_TOWN_ALICANTE.get(name, name)
    w = name.split(' ')
    name = ' '.join(x if i == 0 or x not in ('De', 'Del', 'La', 'Las', 'Los', 'El', 'Y') else x.lower() for i, x in enumerate(w))
    if slug(prov) == 'tenerife':
        name = SAME_TOWN_TENERIFE.get(name, name)
        # Terrasun writes both 'Torviscas Alto' and 'Costa Adeje (Torviscas Alto)'.
        if name not in DESCRIBED and f'Costa Adeje {name}' in DESCRIBED:
            name = f'Costa Adeje {name}'
    return name


for x in items:
    x['town'] = tidy_town(x['town'], x['prov'])

# Agency logo pictures and photos that no longer exist are never shown (list kept by sync/check_images.py).
BLOCK_PATH = f'{DATA}/blocked-images.json'
if os.path.exists(BLOCK_PATH):
    _b = json.load(open(BLOCK_PATH))
    BLOCKED = set(_b.get('logos', [])) | set(_b.get('missing', [])) | set(_b.get('branded', []))
    # Suppliers whose photos all carry their own logo, too faint for the text reader: the letters that start their references.
    _sup = set(_b.get('suppliers', []))
    for x in items:
        own = re.match(r'[A-Za-z]*', x['ref']).group(0).upper() in _sup
        x['imgs'] = [] if own else [u for u in x['imgs'] if u not in BLOCKED]
        if not x['imgs'] or x['imgs'] == [REQUEST]:
            x['imgs'] = [REQUEST]
            rep['shown with "Photos on request"'] += 1

# Listings written by hand keep their own text; their refs are not generated again.
src_old = json.load(open(f'{DATA}/source.json'))
claimed = set(json.loads(os.popen(f"cd {json.dumps(os.path.dirname(os.path.abspath(DATA + '/x')))} && {NODE} -e \"console.log(JSON.stringify(require('./listings').flatMap(l=>l.refs)))\"").read()))
by_ref = {x['ref']: x for x in items}
hand_gone = [r for r in claimed if not r.startswith('RL-') and r not in by_ref]
hand_fp = []
for r in claimed:
    x = by_ref.get(r)
    if x:
        hand_fp.append(x)

# Duplicates: exact match first (same size, rooms and price in one province), then a close match across the two agencies.
TOWN_GROUP = {'orihuela-costa': 'orihuela', 'playa-flamenca': 'orihuela', 'la-zenia': 'orihuela', 'cabo-roig': 'orihuela', 'villamartin': 'orihuela', 'campoamor': 'orihuela', 'punta-prima': 'torrevieja', 'la-mata': 'torrevieja', 'javea-xabia': 'javea', 'xabia': 'javea'}
tgroup = lambda t: TOWN_GROUP.get(slug(t), slug(t))
rank = lambda x: (x['imgs'] != [REQUEST], len(x['imgs']), x['src'] == 'p')
same_town, across = {}, {}
fuzzy = collections.defaultdict(list)


# Photo evidence for the weaker duplicate rules: two listings count as the same home only if they also share a photo.
_checked = json.load(open(f'{DATA}/images-checked.json')) if os.path.exists(f'{DATA}/images-checked.json') else {}
_hkey = lambda u: hashlib.md5(u.encode()).hexdigest()[:16]
_hcache = {}


def photo_hashes(x):
    if x['ref'] not in _hcache:
        hs = [_checked.get(_hkey(u)) for u in (x.get('pimgs') or x['imgs'])[:16]]
        _hcache[x['ref']] = [int(h, 16) for h in hs if h and h not in ('logo', 'missing', 'branded')]
    return _hcache[x['ref']]


_hcount = None


def share_photo(a, b, limit=8, specific=False):
    """True when the two listings have a near-identical photo. specific=True ignores general photos
    (an area or beach picture used by more than 10 listings), which do not prove it is the same home."""
    global _hcount
    if specific and _hcount is None:
        _hcount = collections.Counter(h for x in items for h in set(photo_hashes(x)))
    ha, hb = photo_hashes(a), photo_hashes(b)
    if specific:
        ha = [h for h in ha if _hcount[h] <= 10]
    if not ha or not hb:
        return False  # nothing to compare: no proof that it is the same home
    return any(bin(p ^ q).count('1') <= limit for p in ha for q in hb)


def pkey(x):
    """Province key that is the same for both agencies (they spell some provinces differently)."""
    r = region(x['prov'], x['town'])
    return 'alicante' if r in ('cbn', 'cbs', 'alc') else r


def keys(x):
    tail = (x['kind'] == 'plot', x['beds'], x['baths'], x['area'], x['price'])
    return (tgroup(x['town']),) + tail, (pkey(x),) + tail


for x in hand_fp:
    k1, k2 = keys(x)
    same_town[k1] = across[k2] = x
    fuzzy[(pkey(x), tgroup(x['town']), x['beds'])].append(x)
# Pairs confirmed by hand as the same home (data/manual-duplicates.json): drop the "removed" one if its twin is listed.
_manual = json.load(open(f'{DATA}/manual-duplicates.json')) if os.path.exists(f'{DATA}/manual-duplicates.json') else []
_refs = {x['ref'] for x in items}
_manual_drop = {m['removed']: m for m in _manual if m['kept'] in _refs}
kept = []
pairs = []
for x in sorted([i for i in items if i['ref'] not in claimed], key=rank, reverse=True):
    if x['ref'] in _manual_drop:
        o = by_ref[_manual_drop[x['ref']]['kept']]
        rep['duplicates: confirmed by hand'] += 1
        pairs.append(dict(removed=x['ref'], kept=o['ref'], why='confirmed by hand', price=x['price'], town=x['town'], url=x['url'], kept_url=o['url'], img=x['imgs'][0], kept_img=o['imgs'][0]))
        continue
    k1, k2 = keys(x)
    fk = (pkey(x), tgroup(x['town']), x['beds'])
    o = same_town.get(k1) if x['area'] else None
    label = None
    if o:
        label = 'exact, same agency' if o['src'] == x['src'] else 'exact, both agencies'
    elif x['area'] and k2 in across and across[k2]['src'] != x['src'] and share_photo(x, across[k2]):
        o, label = across[k2], 'exact, both agencies, town named differently'
    else:
        o = next((v for v in fuzzy[fk] if v['src'] != x['src'] and abs(v['price'] - x['price']) <= v['price'] * .01 and x['area'] and v['area'] and abs(v['area'] - x['area']) <= max(3, v['area'] * .05) and (v['price'] == x['price'] or share_photo(x, v))), None)
        if o:
            label = 'near-identical, both agencies'
        else:
            o = next((v for v in fuzzy[fk] if not x['area'] and v['price'] == x['price'] and v['src'] != x['src'] and share_photo(x, v)), None)
            label = 'same price, rooms and town, both agencies' if o else None
        if not o:
            # Same town, rooms and price (within 1%) and the same photo, but the agencies give different sizes (built vs usable area).
            # With a price that is not exactly the same, the shared photo must be specific to the home.
            o = next((v for v in fuzzy[fk] if v['src'] != x['src'] and abs(v['price'] - x['price']) <= v['price'] * .01 and share_photo(x, v, 10, specific=v['price'] != x['price'])), None)
            label = 'same price, rooms, town and photo, both agencies' if o else None
    if o:
        rep['duplicates: ' + label] += 1
        pairs.append(dict(removed=x['ref'], kept=o['ref'], why=label, price=x['price'], town=x['town'], url=x['url'], kept_url=o['url'], img=x['imgs'][0], kept_img=o['imgs'][0]))
        continue
    same_town[k1] = x
    across.setdefault(k2, x)
    fuzzy[fk].append(x)
    kept.append(x)

# Safety stop: if a source looks broken, keep the current site instead of deleting homes.
previous = json.load(open(f'{DATA}/merge-report.json')).get('generated', 0) if os.path.exists(f'{DATA}/merge-report.json') else 0
if '--force' not in sys.argv and len(kept) < previous * .75:
    sys.exit(f'Stopped: only {len(kept)} listings against {previous} last time. Nothing was changed.')
# Hand-added properties that their agency has taken down (data/withdrawn-manual.json) are not shown.
WITHDRAWN = set(json.load(open(f'{DATA}/withdrawn-manual.json'))) if os.path.exists(f'{DATA}/withdrawn-manual.json') else set()
out, source, towns, used = [], {}, {}, set()
for r, s in src_old.items():
    if r in claimed and r in by_ref:
        o = by_ref[r]
        s = dict(s, price=str(o['price']), beds=o['beds'], baths=o['baths'], area=o['area'], plot=o['plot'], imgs=o['imgs'] or s['imgs'])
        source[r] = s
    elif r in claimed and r.startswith('RL-') and r not in WITHDRAWN:
        source[r] = s
# A hand-written listing whose home is for sale again (for example no longer reserved) comes back.
for r in claimed:
    if r in by_ref and r not in source:
        o = by_ref[r]
        source[r] = dict(url=o['url'], price=str(o['price']), beds=o['beds'], baths=o['baths'], area=o['area'], plot=o['plot'], imgs=o['imgs'], **{'from': o['frm']})
for r, s in json.load(open(f'{DATA}/source-manual.json')).items():
    source[r] = s
kept.sort(key=lambda v: (v['status'] != 'new', {'cbs': 0, 'cbn': 0, 'alc': 0}.get(region(v['prov'], v['town']), 1), v['town'], v['price']))
taken = set(ADDRESS.values())
for x in kept:
    feats = [k for k in ORDER if k in x['feats']]
    if 'tourist' in x['feats']:
        feats.append('tourist')
    x['feats'] = feats
    t, d = text(x)
    s = ADDRESS.get(x['ref'])
    if not s or s in used:
        s = x['slug'][:90].strip('-')
    while s in used or s in taken and ADDRESS.get(x['ref']) != s:
        s = s[:85] + '-' + slug(x['ref'])[-4:]
    used.add(s)
    e = dict(slug=s, refs=[x['ref']], region=region(x['prov'], x['town']), town=x['town'], type=x['kind'], status=x['status'], feats=feats, t=t, d=d)
    if x['delivery']:
        e['delivery'] = x['delivery']
    out.append(e)
    source[x['ref']] = dict(url=x['url'], price=str(x['price']), beds=x['beds'], baths=x['baths'], area=x['area'], plot=x['plot'], imgs=x['imgs'], **{'from': x['frm']})
    u, r = town_cyr(x['town'])
    towns[x['town']] = dict(uk=u, ru=r)
for r, s in ADDRESS.items():
    OLD_ADDRESS[s] = r
now = {e['slug'] for e in out}
OLD_ADDRESS = {s: r for s, r in sorted(OLD_ADDRESS.items()) if s not in now}
json.dump(OLD_ADDRESS, open(f'{DATA}/old-addresses.json', 'w'), ensure_ascii=False, indent=0)
today, entry, dates = datetime.date.today().isoformat(), {e['refs'][0]: e for e in out}, {}
for r in sorted(source):
    e = {k: v for k, v in entry.get(r, {}).items() if k != 'slug'}
    h = hashlib.md5(json.dumps([e, source[r]], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:10]
    dates[r] = PAGE_DATES[r] if PAGE_DATES.get(r, [''])[0] == h else [h, today]
json.dump(dates, open(f'{DATA}/page-dates.json', 'w'), indent=0)
json.dump(out, open(f'{DATA}/listings-more.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(source, open(f'{DATA}/source.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(towns, open(f'{DATA}/towns-more.json', 'w'), ensure_ascii=False, indent=0)
report = dict(positiv=sum(i['src'] == 'p' for i in items), terrasun=sum(i['src'] == 't' for i in items), hand_written=len(claimed), generated=len(out), counted=dict(rep), hand_refs_gone=hand_gone,  regions=collections.Counter(e['region'] for e in out), types=collections.Counter(e['type'] for e in out), status=collections.Counter(e['status'] for e in out))
json.dump(report, open(f'{DATA}/merge-report.json', 'w'), ensure_ascii=False, indent=1)
json.dump(pairs, open(f'{DATA}/duplicates-removed.json', 'w'), ensure_ascii=False, indent=0)
print(json.dumps(report, ensure_ascii=False))
print('towns', len(towns), 'unique slugs', len(used))
