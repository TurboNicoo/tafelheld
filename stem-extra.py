"""Tafeltrucs en schermnamen in de stem van Bonno en Lettie (eleven_v4, 25 à 32 per opdracht, losknippen).
Gebruik: python3 stem-extra.py   (12 Runway-opdrachten; bestaande bestanden worden overgeslagen)"""
import json, os, statistics, subprocess, sys
g = {'__file__': os.path.abspath(__file__).replace('stem-extra.py', 'stem-reeks.py'), '__name__': 'lib'}
exec(open(g['__file__']).read(), g)
nl, ROOT = g['g']['nl'], g['ROOT']
g['OUT'] = os.path.join(ROOT, 'stem')  # direct in stem/<held>/

SCHERM = {  # sleutel: (tekst op het scherm, voor het zoeken; gesproken tekst)
    's-wie': 'Wie gaat er oefenen?', 's-juf': 'Juf vraagt!', 's-medailles': 'Mijn medailles', 's-instellingen': 'Instellingen',
    's-kast': 'Mijn prijzenkast', 's-niveau': 'Mijn niveau', 's-spelletjes': 'Spelletjes', 's-ouders': 'Voor ouders',
    's-trucs': 'Tafeltrucs', 's-album': 'Mijn stickerboek', 's-nieuw': 'Nieuwe speler', 's-toets': 'Proeftoets',
    's-rustig': 'Rustig oefenen', 's-hardop': 'Hardop zeggen', 's-prijzenkast': 'Prijzenkast', 's-medailles2': 'Medailles',
    's-stickerboek': 'Stickerboek', 's-lastig': 'Lastige sommen',
    'm-rustig': 'Rustig oefenen. Zonder klok, met tips', 'm-hardop': 'Hardop zeggen. {held} luistert mee',
    'm-juf': 'Juf vraagt. Oefen voor in de klas', 'm-toets': 'Proeftoets. Papier of mondeling', 'm-trucs': 'Tafeltrucs. Slimme ezelsbruggetjes',
}
KORT = {1: 'Keer één blijft hetzelfde.', 2: 'Keer twee is dubbel.', 3: 'Keer drie is dubbel, en er nog één keer bij.',
        4: 'Keer vier is twee keer verdubbelen.', 5: 'Keer vijf is de helft van keer tien. Het antwoord eindigt altijd op nul of vijf.',
        6: 'Keer zes is keer vijf, en er nog één keer bij.', 7: 'Keer zeven is keer vijf plus keer twee.',
        8: 'Keer acht is drie keer verdubbelen.', 9: 'Keer negen is keer tien, en er één keer af.', 10: 'Keer tien: zet een nul achter het getal.'}


def uitleg(a, t):
    n = nl; k = lambda x: n(x)
    s = {
        1: f'{k(a)} keer één is {k(a)}. Eén groepje van {k(a)} is gewoon {k(a)}.',
        2: f'{k(a)} keer twee is {k(a)} plus {k(a)}, en dat is {k(2 * a)}.',
        3: f'{k(a)} keer twee is {k(2 * a)}. Plus nog {k(a)} is {k(3 * a)}.',
        4: f'{k(a)}, verdubbelen is {k(2 * a)}, en nog een keer verdubbelen is {k(4 * a)}.',
        5: f'{k(a)} keer tien is {k(10 * a)}. De helft daarvan is {k(5 * a)}.',
        6: f'{k(a)} keer vijf is {k(5 * a)}. Plus nog {k(a)} is {k(6 * a)}.',
        7: f'{k(a)} keer vijf is {k(5 * a)}, en {k(a)} keer twee is {k(2 * a)}. Samen is dat {k(7 * a)}.',
        8: f'{k(a)}, verdubbelen is {k(2 * a)}, verdubbelen is {k(4 * a)}, en nog een keer verdubbelen is {k(8 * a)}.',
        9: f'{k(a)} keer tien is {k(10 * a)}. Min {k(a)} is {k(9 * a)}.' + (f' Tel de cijfers op: {k((9 * a) // 10)} plus {k((9 * a) % 10)} is negen.' if a > 1 else ''),
        10: f'Zet een nul achter {k(a)}, dan krijg je {k(10 * a)}.',
    }[t]
    return s[0].upper() + s[1:]


def spoken(hero):
    s = {k: v.replace('{held}', hero.capitalize()) for k, v in SCHERM.items()}
    s.update({f't-k{t}': f'De truc van {nl(t)}. {KORT[t]}' for t in KORT})
    s.update({f't-u{a}x{t}': uitleg(a, t) for t in range(1, 11) for a in range(1, 11)})
    return s


def main():
    ids = g['voice_ids']()
    for hero in ['bonno', 'lettie']:
        S = spoken(hero); keys = list(S)
        first = [k for k in keys if not k.startswith('t-u')]  # 33 korte zinnen
        rest = [k for k in keys if k.startswith('t-u')]
        for b in [first] + [rest[i:i + 25] for i in range(0, len(rest), 25)]:
            if all(os.path.exists(os.path.join(ROOT, 'stem', hero, k + '.mp3')) for k in b): continue
            try:
                r = g['split'](g['tts'](' [pause] [pause] '.join(S[k] for k in b), ids[hero]), b, hero)
            except Exception as e:  # noqa: BLE001
                r = f'FOUT {e}'
                if '429' in r: sys.exit('Daglimiet bereikt; morgen opnieuw starten.')
            print(hero, b[0], '…', b[-1], r, flush=True)
        # controle: duur per teken; afwijkers opnieuw laten maken (bestand weggooien)
        ratio = {}
        for k in keys:
            f = os.path.join(ROOT, 'stem', hero, k + '.mp3')
            if os.path.exists(f):
                d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
                ratio[k] = d / len(S[k])
        med = statistics.median(ratio.values())
        for k, r in ratio.items():
            if not 0.6 * med < r < 1.6 * med: print('VREEMD', hero, k, round(r / med, 2), S[k])
    z = json.load(open(os.path.join(ROOT, 'stem', 'zinnen.json')))
    z.update({k: v for k, v in SCHERM.items()})
    json.dump(z, open(os.path.join(ROOT, 'stem', 'zinnen.json'), 'w'), ensure_ascii=False)
    print('klaar')


if __name__ == '__main__':
    main()
