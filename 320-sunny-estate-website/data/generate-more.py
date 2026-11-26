# Creates data/listings-more.json from listings read directly from Positiv House.
# Every title and description is assembled only from the agency's own fields, so nothing is invented.
# Usage: python3 generate-more.py <parsed.json> <folder of this file>
import collections, json, os, re, sys

parsed = json.load(open(sys.argv[1]))
here = sys.argv[2]
LIMIT = 112
CAP = {'Torrevieja': 16, 'Orihuela': 12, 'Pilar de la Horadada': 7}

REGION = {
    'cbn': ['Altea', 'Alfas Del Pi', 'Benidorm', 'Benissa', 'Benitachell', 'Calpe', 'Denia', 'Finestrat', 'La Nucia', 'Moraira', 'Polop', 'Villajoyosa', 'Penaguila'],
    'alc': ['Alicante', 'Gran Alacant', 'Santa Pola', 'Mutxamel', 'Elche'],
    'cbs': ['Torrevieja', 'Orihuela', 'Pilar de la Horadada', 'Rojales', 'San Miguel de Salinas', 'Guardamar del Segura', 'Benijofar', 'Algorfa', 'Los Montesinos', 'Pinar de Campoverde',
            'Ciudad Quesada', 'Mil Palmeras', 'San Fulgencio', 'Rafal', 'Daya Nueva', 'Redovan', 'Benferri', 'La Romana', 'Hondón de las Nieves'],
}
TOWN_REGION = {t: r for r, ts in REGION.items() for t in ts}
TOWN_NAME = {'Alfas Del Pi': "L'Alfàs del Pi", 'La Nucia': 'La Nucía', 'Benijofar': 'Benijófar', 'Denia': 'Dénia', 'Penaguila': 'Penàguila', 'Benitachell': 'Benitachell'}
FEAT = {
    'Piscina privada': 'privpool', 'Piscina comunitaria': 'pool', 'Vista al mar': 'sea', 'Vistas al mar': 'sea', 'Vistas a la montaña': 'mountain', 'Terraza': 'terrace', 'Jardín': 'garden',
    'Azotea transitable': 'solarium', 'Ascensor': 'lift', 'Aire acondicionado': 'ac', 'Aire Acondicionado': 'ac', 'Garaje': 'parking', 'Estacionamiento privado': 'parking', 'Parking': 'parking',
    'Estacionamiento subterráneo': 'parking', 'Cuarto de almacenamiento': 'storage', 'Almacenamiento': 'storage', 'Gimnasio': 'gym', 'Balneario': 'spa', 'Campo de golf': 'golf',
    'Amueblado': 'furnished', 'Muebles': 'furnished', 'Seguridad': 'security', 'Sótanos': 'basement', 'parrilla': 'bbq', 'Energía Solar': 'solar', 'Cancha de pádel': 'padel',
    'Se permiten mascotas': 'pets', 'Domótica': 'smart',
}
ORDER = ['privpool', 'sea', 'pool', 'mountain', 'garden', 'solarium', 'terrace', 'golf', 'spa', 'gym', 'padel', 'parking', 'lift', 'ac', 'storage', 'basement', 'furnished', 'solar', 'smart', 'bbq', 'security', 'pets']
LABEL = {
    'en': {'privpool': 'a private pool', 'sea': 'sea views', 'pool': 'a communal pool', 'mountain': 'mountain views', 'garden': 'a garden', 'solarium': 'a roof terrace', 'terrace': 'a terrace', 'golf': 'golf nearby', 'spa': 'a spa', 'gym': 'a gym', 'padel': 'a padel court', 'parking': 'parking', 'lift': 'a lift', 'ac': 'air conditioning', 'storage': 'a storage room', 'basement': 'a basement', 'furnished': 'furniture', 'solar': 'solar energy', 'smart': 'home automation', 'bbq': 'a barbecue', 'security': 'security', 'pets': 'pets allowed'},
    'es': {'privpool': 'piscina privada', 'sea': 'vistas al mar', 'pool': 'piscina comunitaria', 'mountain': 'vistas a la montaña', 'garden': 'jardín', 'solarium': 'azotea transitable', 'terrace': 'terraza', 'golf': 'golf cercano', 'spa': 'spa', 'gym': 'gimnasio', 'padel': 'pista de pádel', 'parking': 'parking', 'lift': 'ascensor', 'ac': 'aire acondicionado', 'storage': 'trastero', 'basement': 'sótano', 'furnished': 'muebles', 'solar': 'energía solar', 'smart': 'domótica', 'bbq': 'barbacoa', 'security': 'seguridad', 'pets': 'se admiten mascotas'},
    'uk': {'privpool': 'приватний басейн', 'sea': 'вид на море', 'pool': 'спільний басейн', 'mountain': 'вид на гори', 'garden': 'сад', 'solarium': 'тераса на даху', 'terrace': 'тераса', 'golf': 'гольф поруч', 'spa': 'спа', 'gym': 'спортзал', 'padel': 'корт для паделу', 'parking': 'паркінг', 'lift': 'ліфт', 'ac': 'кондиціонер', 'storage': 'комора', 'basement': 'підвал', 'furnished': 'меблі', 'solar': 'сонячна енергія', 'smart': '«розумний дім»', 'bbq': 'барбекю', 'security': 'охорона', 'pets': 'можна з тваринами'},
    'ru': {'privpool': 'частный бассейн', 'sea': 'вид на море', 'pool': 'общий бассейн', 'mountain': 'вид на горы', 'garden': 'сад', 'solarium': 'терраса на крыше', 'terrace': 'терраса', 'golf': 'гольф рядом', 'spa': 'спа', 'gym': 'спортзал', 'padel': 'корт для падела', 'parking': 'паркинг', 'lift': 'лифт', 'ac': 'кондиционер', 'storage': 'кладовая', 'basement': 'подвал', 'furnished': 'мебель', 'solar': 'солнечная энергия', 'smart': '«умный дом»', 'bbq': 'барбекю', 'security': 'охрана', 'pets': 'можно с животными'},
}
TYPE = {
    'villa': {'en': 'villa', 'es': ('villa', 'f'), 'uk': ('вілла', 'f'), 'ru': ('вилла', 'f')},
    'apartment': {'en': 'apartment', 'es': ('apartamento', 'm'), 'uk': ('квартира', 'f'), 'ru': ('квартира', 'f')},
    'penthouse': {'en': 'penthouse', 'es': ('ático', 'm'), 'uk': ('пентхаус', 'm'), 'ru': ('пентхаус', 'm')},
    'townhouse': {'en': 'townhouse', 'es': ('adosado', 'm'), 'uk': ('таунхаус', 'm'), 'ru': ('таунхаус', 'm')},
    'bungalow': {'en': 'bungalow', 'es': ('bungalow', 'm'), 'uk': ('бунгало', 'n'), 'ru': ('бунгало', 'n')},
}
UK_TOWN = {"L'Alfàs del Pi": 'Л’Альфас-дель-Пі', 'Altea': 'Альтеа', 'Benissa': 'Бенісса', 'Benitachell': 'Бенітачель', 'Dénia': 'Денія', 'La Nucía': 'Ла-Нусія', 'Moraira': 'Морайра', 'Polop': 'Полоп', 'Penàguila': 'Пенагіла', 'Gran Alacant': 'Гран-Алакант', 'Santa Pola': 'Санта-Пола', 'Mutxamel': 'Мучамель', 'Elche': 'Ельче', 'Orihuela': 'Оріуела', 'Pilar de la Horadada': 'Пілар-де-ла-Орадада', 'Rojales': 'Рохалес', 'San Miguel de Salinas': 'Сан-Мігель-де-Салінас', 'Guardamar del Segura': 'Гуардамар-дель-Сегура', 'Benijófar': 'Беніхофар', 'Algorfa': 'Альгорфа', 'Los Montesinos': 'Лос-Монтесінос', 'Pinar de Campoverde': 'Пінар-де-Камповерде', 'Ciudad Quesada': 'Сьюдад-Кесада', 'Mil Palmeras': 'Міль-Пальмерас', 'San Fulgencio': 'Сан-Фульхенсіо', 'Rafal': 'Рафаль', 'Daya Nueva': 'Дайя-Нуева', 'Redovan': 'Редован', 'Benferri': 'Бенферрі', 'La Romana': 'Ла-Романа', 'Hondón de las Nieves': 'Ондон-де-лас-Ньєвес'}
RU_TOWN = {"L'Alfàs del Pi": 'Л’Альфас-дель-Пи', 'Altea': 'Альтеа', 'Benissa': 'Бенисса', 'Benitachell': 'Бенитачель', 'Dénia': 'Дения', 'La Nucía': 'Ла-Нусия', 'Moraira': 'Морайра', 'Polop': 'Полоп', 'Penàguila': 'Пенагила', 'Gran Alacant': 'Гран-Алакант', 'Santa Pola': 'Санта-Пола', 'Mutxamel': 'Мучамель', 'Elche': 'Эльче', 'Orihuela': 'Ориуэла', 'Pilar de la Horadada': 'Пилар-де-ла-Орадада', 'Rojales': 'Рохалес', 'San Miguel de Salinas': 'Сан-Мигель-де-Салинас', 'Guardamar del Segura': 'Гуардамар-дель-Сегура', 'Benijófar': 'Бенихофар', 'Algorfa': 'Альгорфа', 'Los Montesinos': 'Лос-Монтесинос', 'Pinar de Campoverde': 'Пинар-де-Камповерде', 'Ciudad Quesada': 'Сьюдад-Кесада', 'Mil Palmeras': 'Миль-Пальмерас', 'San Fulgencio': 'Сан-Фульхенсио', 'Rafal': 'Рафаль', 'Daya Nueva': 'Дайя-Нуэва', 'Redovan': 'Редован', 'Benferri': 'Бенферри', 'La Romana': 'Ла-Романа', 'Hondón de las Nieves': 'Ондон-де-лас-Ньевес'}


def n(s):
    m = re.search(r'\d+', re.sub(r'[.\s]', '', str(s or '')))
    return int(m.group()) if m else None


def plural(x, one, few, many):
    a, b = x % 10, x % 100
    return one if a == 1 and b != 11 else few if 2 <= a <= 4 and not 12 <= b <= 14 else many


def join_en(xs):
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]


def classify(x):
    title = x['title'].lower()
    slug = x['url'].split('/propiedades/')[1].lower()
    head = title.split(' de ')[0]
    if 'aticos' in slug or 'ático' in head or 'atico' in head:
        kind = 'penthouse'
    elif 'adosado' in head:
        kind = 'townhouse'
    elif 'bungalow' in head:
        kind = 'bungalow'
    elif 'villa' in head or 'chalet' in head or 'casa' in head:
        kind = 'villa'
    elif 'apartamento' in head or 'piso' in head:
        kind = 'apartment'
    else:
        return None
    if 'obra nueva' in title:
        status = 'new'
    elif 'segunda mano' in title or 'reformad' in title:
        status = 'resale'
    else:
        return None
    return kind, status


def build(x, order):
    kind, status = classify(x)
    town = x['loc'].split(',')[0].strip()
    display = TOWN_NAME.get(town, town)
    beds, baths, area, plot = n(x['beds']), n(x['baths']), n(x['area']), n(x['plot'])
    keys = {FEAT[f] for f in x['feat'] if f in FEAT}
    title_l = x['title'].lower()
    if 'vistas al mar' in title_l:
        keys.add('sea')
    if 'piscina comunitaria' in title_l:
        keys.add('pool')
    if 'piscina privada' in title_l:
        keys.add('privpool')
    if 'privpool' in keys:
        keys.discard('pool')
    feats = [k for k in ORDER if k in keys]
    lead = next((k for k in ('privpool', 'sea', 'pool') if k in keys), None)
    t = TYPE[kind]
    show = feats[:7]

    with_en = {'privpool': ' with private pool', 'sea': ' with sea views', 'pool': ' with communal pool', None: ''}[lead]
    en_t = ('New ' if status == 'new' else 'Resale ') + f"{beds}-bedroom {t['en']}{with_en} in {display}"
    es_n, es_g = t['es']
    es_new = {'m': 'nuevo', 'f': 'nueva'}[es_g]
    es_tail = {'privpool': ' con piscina privada', 'sea': ' con vistas al mar', 'pool': ' con piscina comunitaria', None: ''}[lead]
    es_word = plural(beds, 'dormitorio', 'dormitorios', 'dormitorios') if beds != 1 else 'dormitorio'
    es_t = f"{es_n.capitalize()}{' ' + es_new if status == 'new' else ' de segunda mano'} de {beds} {es_word}{es_tail} en {display}"
    uk_n, uk_g = t['uk']
    ru_n, ru_g = t['ru']
    uk_new = {'m': 'Новий', 'f': 'Нова', 'n': 'Нове'}[uk_g]
    ru_new = {'m': 'Новый', 'f': 'Новая', 'n': 'Новое'}[ru_g]
    uk_b = 'спальнею' if beds == 1 else 'спальнями'
    ru_b = 'спальней' if beds == 1 else 'спальнями'
    uk_tail = {'privpool': ' та приватним басейном', 'sea': ' та видом на море', 'pool': ' та спільним басейном', None: ''}[lead]
    ru_tail = {'privpool': ' и частным бассейном', 'sea': ' и видом на море', 'pool': ' и общим бассейном', None: ''}[lead]
    uk_name = UK_TOWN.get(display) or {'Torrevieja': 'Торрев’єха', 'Alicante': 'Аліканте', 'Benidorm': 'Бенідорм', 'Finestrat': 'Фінестрат', 'Calpe': 'Кальпе', 'Villajoyosa': 'Вільяхойоса'}[display]
    ru_name = RU_TOWN.get(display) or {'Torrevieja': 'Торревьеха', 'Alicante': 'Аликанте', 'Benidorm': 'Бенидорм', 'Finestrat': 'Финестрат', 'Calpe': 'Кальпе', 'Villajoyosa': 'Вильяхойоса'}[display]
    uk_t = (f"{uk_new} {uk_n}" if status == 'new' else f"{uk_n.capitalize()} на вторинному ринку") + f" з {beds} {uk_b}{uk_tail}, {uk_name}"
    ru_t = (f"{ru_new} {ru_n}" if status == 'new' else f"{ru_n.capitalize()} на вторичном рынке") + f" с {beds} {ru_b}{ru_tail}, {ru_name}"

    art = 'An' if t['en'][0] in 'a' and status == 'new' and False else 'A'
    en_d = f"{art} {'new-build' if status == 'new' else 'resale'} {t['en']} in {display} on the Costa Blanca, with {beds} {'bedroom' if beds == 1 else 'bedrooms'}, {baths} {'bathroom' if baths == 1 else 'bathrooms'} and {area} m² of built area" + (f" on {'an' if str(plot)[0] == '8' or str(plot)[:2] in ('11', '18') else 'a'} {plot:,} m² plot." if plot else '.')
    es_d = f"{es_n.capitalize()} {'de obra nueva' if status == 'new' else 'de segunda mano'} en {display}, en la Costa Blanca, con {beds} {'dormitorio' if beds == 1 else 'dormitorios'}, {baths} {'baño' if baths == 1 else 'baños'} y {area} m² construidos" + (f" en una parcela de {plot:,} m²." if plot else '.').replace(',', '.')
    uk_d = (f"{uk_new} {uk_n}" if status == 'new' else f"{uk_n.capitalize()} на вторинному ринку") + f" на Коста-Бланці ({uk_name}): {beds} {plural(beds, 'спальня', 'спальні', 'спалень')}, {baths} {plural(baths, 'ванна кімната', 'ванні кімнати', 'ванних кімнат')}, площа {area} м²" + (f", ділянка {plot:,} м².".replace(',', ' ', 1).replace(' ', ', ', 1) if False else (f", ділянка {str(plot)} м²." if plot else '.'))
    ru_d = (f"{ru_new} {ru_n}" if status == 'new' else f"{ru_n.capitalize()} на вторичном рынке") + f" на Коста-Бланке ({ru_name}): {beds} {plural(beds, 'спальня', 'спальни', 'спален')}, {baths} {plural(baths, 'ванная комната', 'ванные комнаты', 'ванных комнат')}, площадь {area} м²" + (f", участок {str(plot)} м²." if plot else '.')
    if show:
        en_d += ' It offers ' + join_en([LABEL['en'][k] for k in show]) + '.'
        es_items = [LABEL['es'][k] for k in show]
        es_d += ' Incluye ' + (es_items[0] if len(es_items) == 1 else ', '.join(es_items[:-1]) + ' y ' + es_items[-1]) + '.'
        uk_d += ' Серед переваг: ' + ', '.join(LABEL['uk'][k] for k in show) + '.'
        ru_d += ' Среди преимуществ: ' + ', '.join(LABEL['ru'][k] for k in show) + '.'
    en_d += ' Ask Nataliya for the plans, the full details and a viewing.' if status == 'new' else ' Ask Nataliya for the full details and a viewing.'
    es_d += ' Pide a Nataliya los planos, todos los detalles y una visita.' if status == 'new' else ' Pide a Nataliya todos los detalles y una visita.'
    uk_d += ' Запитайте в Наталії плани, усі деталі та запишіться на перегляд.' if status == 'new' else ' Запитайте в Наталії всі деталі та запишіться на перегляд.'
    ru_d += ' Спросите у Натальи планы, все детали и запишитесь на просмотр.' if status == 'new' else ' Спросите у Натальи все детали и запишитесь на просмотр.'
    return {
        'slug': x['url'].split('/propiedades/')[1].split('?')[0][-70:].strip('-'), 'refs': [x['ref']], 'region': TOWN_REGION[town], 'town': display,
        'type': kind, 'status': status, 'feats': feats, 'order_hint': order,
        't': {'en': en_t, 'es': es_t, 'uk': uk_t, 'ru': ru_t}, 'd': {'en': en_d, 'es': es_d, 'uk': uk_d, 'ru': ru_d},
    }


source = json.load(open(os.path.join(here, 'source.json')))
ok = []
reject = collections.Counter()
for r, x in parsed.items():
    town = (x['loc'] or '').split(',')[0].strip()
    if r in source:
        reject['already on site'] += 1
    elif x['state'] != ['En venta']:
        reject['not for sale'] += 1
    elif town not in TOWN_REGION:
        reject['town outside list'] += 1
    elif len(x['imgs']) < 4:
        reject['fewer than 4 photos'] += 1
    elif not (n(x['price']) and n(x['beds']) and n(x['baths']) and n(x['area'])) or n(x['price']) < 60000:
        reject['missing price, rooms or size'] += 1
    elif not classify(x):
        reject['type or condition unclear'] += 1
    else:
        ok.append(x)
by = collections.defaultdict(list)
for x in sorted(ok, key=lambda v: n(v['price'])):
    by[x['loc'].split(',')[0].strip()].append(x)
picked = []
for town, xs in by.items():
    cap = CAP.get(town, 9)
    if len(xs) > cap:  # keep an even spread of prices within the town
        xs = [xs[round(i * (len(xs) - 1) / (cap - 1))] for i in range(cap)]
    picked += xs
picked = sorted(picked, key=lambda v: -len(by[v['loc'].split(',')[0].strip()]))[:LIMIT]
picked.sort(key=lambda v: (TOWN_REGION[v['loc'].split(',')[0].strip()], v['loc'], n(v['price'])))
out = [build(x, i) for i, x in enumerate(picked)]
for x in picked:
    source[x['ref']] = {k: x.get(k) for k in ('url', 'price', 'beds', 'baths', 'area', 'plot', 'imgs')}
    source[x['ref']]['from'] = False
json.dump(out, open(os.path.join(here, 'listings-more.json'), 'w'), ensure_ascii=False, indent=1)
json.dump(source, open(os.path.join(here, 'source.json'), 'w'), ensure_ascii=False, indent=1)
towns = {TOWN_NAME.get(k, k): {'uk': UK_TOWN[TOWN_NAME.get(k, k)], 'ru': RU_TOWN[TOWN_NAME.get(k, k)]} for k in TOWN_REGION if TOWN_NAME.get(k, k) in UK_TOWN}
json.dump(towns, open(os.path.join(here, 'towns-more.json'), 'w'), ensure_ascii=False, indent=1)
print('eligible', len(ok), 'picked', len(out), 'rejected', dict(reject))
print(collections.Counter(o['region'] for o in out), collections.Counter(o['type'] for o in out), collections.Counter(o['status'] for o in out))
print(collections.Counter(o['town'] for o in out).most_common())
print(len({o['slug'] for o in out}), 'unique slugs;', len({o['t']['en'] for o in out}), 'unique titles')
for o in out[::37]:
    print(json.dumps({k: o[k] for k in ('t', 'd')}, ensure_ascii=False)[:1400])
