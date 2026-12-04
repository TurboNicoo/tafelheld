"""Maakt de stemmen van Bonno en Lettie voor Tafelheld via de Runway API (eenmalig, kost credits).

Gebruik:  python3 stem-maken.py test     -> per held 4 proefzinnen (± 8 credits)
          python3 stem-maken.py alles    -> alle zinnen (± 830 credits), slaat bestaande over
De sleutel staat in .env (RUNWAY_API_KEY=...), nooit in git of op de site.
Stemvoorbeelden: stem-bron/<held>.wav (uit het Kling-filmpje van Bonno Kan Alles).
"""
import base64, concurrent.futures as cf, json, os, subprocess, sys, time, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
API = 'https://api.dev.runwayml.com/v1'
KEY = next((l.split('=', 1)[1].strip().strip('"\'') for l in open(os.path.join(ROOT, '.env')) if l.startswith('RUNWAY_API_KEY=')), '')
if not KEY:
    sys.exit('Geen RUNWAY_API_KEY in .env')
HEROES = ['bonno', 'lettie']
VOICES_FILE = os.path.join(ROOT, 'stem-bron', 'voices.json')

U = ['', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen']
TEEN = ['tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien']
TENS = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig']


def nl(n):
    if n == 0: return 'nul'
    if n == 100: return 'honderd'
    if n < 10: return U[n]
    if n < 20: return TEEN[n - 10]
    t, u = divmod(n, 10)
    if not u: return TENS[t]
    return U[u] + ('ën' if U[u].endswith('e') else 'en') + TENS[t]


def lines():
    out = {}
    for t in range(1, 11):
        for a in range(1, 11):
            out[f'q-{a}x{t}'] = f'Hoeveel is {nl(a)} keer {nl(t)}?'
            out[f'r-{a}x{t}'] = f'{nl(a)} keer {nl(t)} is {nl(a * t)}.'.capitalize()
            out[f'qd-{a}x{t}'] = f'Hoeveel is {nl(a * t)} gedeeld door {nl(t)}?'
            out[f'rd-{a}x{t}'] = f'{nl(a * t)} gedeeld door {nl(t)} is {nl(a)}.'.capitalize()
    for i, p in enumerate(['Goed zo!', 'Super!', 'Top!', 'Knap gedaan!', 'Yes!', 'Geweldig!', 'Klopt!', 'Lekker bezig!', 'Wauw!',
                           'Ja, goed zo!', 'Probeer nog eens.', 'Geeft niks.', 'Hoi! Kies een missie.']):
        out[f'p{i}'] = p
    return out


def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={'Authorization': 'Bearer ' + KEY, 'X-Runway-Version': '2024-11-06', 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise RuntimeError(f'{e.code} {e.read()[:300]!r}') from None


def voice_ids():
    ids = json.load(open(VOICES_FILE)) if os.path.exists(VOICES_FILE) else {}
    for h in HEROES:
        if h in ids: continue
        data = base64.b64encode(open(os.path.join(ROOT, 'stem-bron', h + '.wav'), 'rb').read()).decode()
        v = call('POST', '/voices', {'name': f'Tafelheld {h}', 'from': {'type': 'audio', 'audio': 'data:audio/wav;base64,' + data}})
        vid = v['id']
        while (s := call('GET', f'/voices/{vid}'))['status'] == 'PROCESSING': time.sleep(3)
        if s['status'] != 'READY': sys.exit(f'Stem {h} mislukt: {s}')
        ids[h] = vid; json.dump(ids, open(VOICES_FILE, 'w'))
        print('stem klaar:', h)
    return ids


def make(hero, vid, key, text):
    dst = os.path.join(ROOT, 'stem', hero, key + '.mp3')
    if os.path.exists(dst): return 'al'
    for attempt in range(4):
        try:
            task = call('POST', '/text_to_speech', {'model': 'eleven_multilingual_v2', 'promptText': text, 'voice': {'type': 'custom', 'id': vid}})
            while (s := call('GET', f"/tasks/{task['id']}"))['status'] in ('PENDING', 'RUNNING', 'THROTTLED'): time.sleep(2)
            if s['status'] != 'SUCCEEDED': raise RuntimeError(s.get('failure') or s['status'])
            raw = urllib.request.urlopen(s['output'][0], timeout=60).read()
            tmp = dst + '.src'; open(tmp, 'wb').write(raw)
            # stilte voor/achter weg, mono 64 kbps, even hard
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af',
                            'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16',
                            '-ac', '1', '-ar', '44100', '-b:a', '64k', dst], check=True)
            os.remove(tmp)
            return 'ok'
        except Exception as e:  # noqa: BLE001
            err = e; time.sleep(5 * (attempt + 1))
    return f'FOUT {err}'


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'test'
    L = lines()
    if mode == 'test':
        L = {k: L[k] for k in ['q-7x8', 'r-7x8', 'qd-6x4', 'p0']}
    ids = voice_ids()
    jobs = [(h, ids[h], k, t) for h in HEROES for k, t in L.items()]
    for h in HEROES: os.makedirs(os.path.join(ROOT, 'stem', h), exist_ok=True)
    print(f'{len(jobs)} zinnen…')
    fails = 0
    with cf.ThreadPoolExecutor(4) as ex:
        for i, (j, r) in enumerate(zip(jobs, ex.map(lambda j: make(*j), jobs)), 1):
            if r.startswith('FOUT'): fails += 1; print(j[0], j[2], r)
            if i % 50 == 0: print(i, 'klaar')
    json.dump({k: t for k, t in lines().items()}, open(os.path.join(ROOT, 'stem', 'zinnen.json'), 'w'), ensure_ascii=False)
    print('klaar, fouten:', fails)


if __name__ == '__main__':
    main()
