"""Plus- en minsommen (tot 20) in de stem van Bonno en Lettie. eleven_v4, ± 23 zinnen per opdracht.
Gebruik: python3 stem-plusmin.py toon | proef | alles"""
import json, os, sys
g = {'__file__': os.path.abspath(__file__).replace('stem-plusmin.py', 'stem-prijs.py'), '__name__': 'lib'}
src = open(g['__file__']).read().split("if __name__ == '__main__':")[0]
ARGV = sys.argv; sys.argv = ['x', os.environ.get('MODEL', 'eleven_v4')]
exec(src, g)
sys.argv = ARGV
ROOT = g['ROOT']; lib = g['g']
nl = lambda n: 'één' if n == 1 else g['nl'](n)


def sums():
    out = []
    for a in range(1, 11):
        for b in range(1, 11):
            if a + b <= 10: out.append((a, b, 'p'))
            if a - b >= 1: out.append((a, b, 'm'))
    for a in range(10, 20):
        for b in range(1, 10):
            if a % 10 + b <= 9: out.append((a, b, 'p'))
            if a > 10 and b <= a - 10: out.append((a, b, 'm'))
    for a in range(2, 10):
        for b in range(2, 10):
            if a + b > 10: out.append((a, b, 'p'))
    for a in range(11, 19):
        for b in range(2, 10):
            if 2 <= a - b < 10: out.append((a, b, 'm'))
    return out


def lines():
    L = {'s-plusmin': 'Plus en min', 'm-plusmin': 'Plus en min. Optellen en aftrekken'}
    for a, b, o in sums():
        w = 'plus' if o == 'p' else 'min'; c = a + b if o == 'p' else a - b
        L[f'q-{a}{o}{b}'] = f'Hoeveel is {nl(a)} {w} {nl(b)}?'
        r = f'{nl(a)} {w} {nl(b)} is {nl(c)}.'
        L[f'r-{a}{o}{b}'] = r[0].upper() + r[1:]
    return L


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'toon'
    L = lines()
    if mode == 'toon':
        print(len(L)); [print(k, '|', v) for k, v in list(L.items())[:12]]; sys.exit()
    ids = lib['voice_ids']()
    for hero in ['bonno', 'lettie']:
        keys = [k for k in L if not os.path.exists(os.path.join(ROOT, 'stem', hero, k + '.mp3'))]
        B = int(os.environ.get('BATCH', 30)); batches = [keys[i:i + B] for i in range(0, len(keys), B)]
        if mode == 'proef': batches = batches[:1]
        for b in batches:
            for attempt in range(2):
                try:
                    r = lib['split'](g['tts'](' [pause] [pause] '.join(L[k] for k in b), ids[hero]), b, hero)
                except Exception as e:  # noqa: BLE001
                    r = f'FOUT {e}'
                    if '429' in r: sys.exit('Daglimiet bereikt.')
                print(hero, b[0], '…', b[-1], r, flush=True)
                if r == 'ok': break
        if mode == 'proef': break
