"""Bekers en stickers in de stem van Bonno en Lettie. Gebruikt eleven_v4_turbo (eigen daglimiet), zelfde gekloonde stem."""
import json, os, re, sys, time, urllib.request
g = {'__file__': os.path.abspath(__file__).replace('stem-prijs.py', 'stem-reeks.py'), '__name__': 'lib'}
exec(open(g['__file__']).read(), g)
ROOT = g['ROOT']; nl = g['g']['nl']; call = g['call']; g['OUT'] = os.path.join(ROOT, 'stem')
MODEL = sys.argv[1] if len(sys.argv) > 1 else 'eleven_v4_turbo'


def num(n):
    n = int(n)
    if n == 1000: return 'duizend'
    if n >= 100 and n % 100 == 0: return ('' if n == 100 else nl(n // 100)) + 'honderd'
    return nl(n)


def say(s):
    s = re.sub(r'(\d+) : (\d+) = (\d+)', lambda m: f'{num(m[1])} gedeeld door {num(m[2])} is {num(m[3])}', s)
    s = s.replace('"', '').replace(' (', ', ').replace(')', '').replace('Juf vraagt!', 'Juf vraagt')
    s = re.sub(r'\d+', lambda m: num(m[0]), s)
    s = s.replace('van een, twee', 'van één, twee')
    s = re.sub(r'\. ([a-z])', lambda m: '. ' + m[1].upper(), s)
    return s[0].upper() + s[1:]


TIER = {'brons': 'bronzen beker', 'zilver': 'zilveren beker', 'goud': 'gouden beker'}


def lines(hero, data):
    L = {'c-nieuw': 'Nieuwe beker!', 'st-dag': 'Sticker van de dag!', 'st-glim': 'Een glimsticker!', 'st-tik': 'Tik op het pakje!'}
    for i, name, how, tier in data['t']:
        m = re.match(r'(.*): (brons|zilver|goud)$', name)
        nm = f'{m[1].rstrip("?")}, {TIER[m[2]]}' if m else name
        L['c-' + i] = say(f'{nm}. {how}')
    for i, name in data['s']:
        L['st-' + i] = say(name) + '!'
    return L


def tts(text, vid):
    task = call('POST', '/text_to_speech', {'model': MODEL, 'promptText': text, 'voice': {'type': 'custom', 'id': vid}, 'languageCode': 'nl', 'stability': 0.55, 'speed': 0.95, 'seed': 7})
    while (s := call('GET', f"/tasks/{task['id']}"))['status'] in ('PENDING', 'RUNNING', 'THROTTLED'): time.sleep(2)
    if s['status'] != 'SUCCEEDED': raise RuntimeError(s.get('failure') or s['status'])
    return urllib.request.urlopen(s['output'][0], timeout=60).read()


if __name__ == '__main__':
    data = json.load(open(os.path.join(ROOT, 'stem-bron', 'prijzen.json')))
    if 'toon' in sys.argv:
        for k, v in lines('lettie', data['lettie']).items(): print(k, '|', v)
        sys.exit()
    ids = g['voice_ids']()
    for hero in ['bonno', 'lettie']:
        L = lines(hero, data[hero])
        keys = [k for k in L if not os.path.exists(os.path.join(ROOT, 'stem', hero, k + '.mp3'))]
        for b in [keys[i:i + 23] for i in range(0, len(keys), 23)]:
            try:
                r = g['split'](tts(' [pause] [pause] '.join(L[k] for k in b), ids[hero]), b, hero)
            except Exception as e:  # noqa: BLE001
                r = f'FOUT {e}'
            print(hero, b[0], '…', b[-1], r, flush=True)
