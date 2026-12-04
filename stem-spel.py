"""Zinnen voor de spelletjes in de stem van Bonno en Lettie (1 Runway-opdracht per held)."""
import json, os, sys
g = {'__file__': os.path.abspath(__file__).replace('stem-spel.py', 'stem-reeks.py'), '__name__': 'lib'}
exec(open(g['__file__']).read(), g)
ROOT = g['ROOT']; g['OUT'] = os.path.join(ROOT, 'stem')
SPEL = {
    'g-i-balloon': 'Ballonnen knallen! Tik op de ballon met het goede antwoord, voordat hij wegvliegt!',
    'g-i-memory': 'Tafel-memory! Draai de kaartjes om, en zoek de som en het antwoord die bij elkaar horen.',
    'g-i-rocket': 'Kies het goede antwoord, en ik vlieg omhoog, tot in de ruimte!',
    'g-i-truefalse': 'Waar of niet waar? Klopt de som? Tik zo snel je kunt op waar, of niet waar.',
    'g-i-missing': 'Wat mist er? Er mist een getal in de som. Welk getal hoort op de plek van het vraagteken?',
    'g-i-stairs': 'Tafeltrap! Tel met sprongen van de tafel, en help mij de trap op!',
    'g-i-sprint': 'Tafelsprint! Typ zo veel mogelijk antwoorden in één minuut. Voor echte kampioenen!',
    'g-ja1': 'Ja!', 'g-ja2': 'Raak!', 'g-ja3': 'Lekker!', 'g-ja4': 'Top!', 'g-ja5': 'Goed zo!', 'g-ja6': 'Yes!',
    'g-hoger': 'Hoger!', 'g-gevonden': 'Gevonden!', 'g-knal': 'Knal!',
    'g-nee1': 'Oeps!', 'g-nee2': 'Bijna!', 'g-nee3': 'Nee, die niet.', 'g-nee4': 'Hmm, kijk nog eens.',
    'g-o-record': 'Nieuw record!', 'g-o-brons': 'Je hebt een bronzen beker!', 'g-o-zilver': 'Je hebt een zilveren beker!',
    'g-o-goud': 'Je hebt de gouden beker! Wat een kanjer!', 'g-o-bijna': 'Bijna een beker! Probeer het nog eens.',
    'g-o-klaar': 'Klaar! Alle kaartjes gevonden!', 'g-o-tijd': 'De tijd is om!',
    'g-l2': 'Dit spelletje komt vrij op niveau twee.', 'g-l3': 'Dit spelletje komt vrij op niveau drie.',
    'g-l4': 'Dit spelletje komt vrij op niveau vier.', 'g-l5': 'Dit spelletje komt vrij op niveau vijf.',
}
ids = g['voice_ids']()
for hero in ['bonno', 'lettie']:
    keys = [k for k in SPEL if not os.path.exists(os.path.join(ROOT, 'stem', hero, k + '.mp3'))]
    if not keys: continue
    try:
        r = g['split'](g['tts'](' [pause] [pause] '.join(SPEL[k] for k in keys), ids[hero]), keys, hero)
    except Exception as e:  # noqa: BLE001
        r = f'FOUT {e}'
    print(hero, len(keys), r, flush=True)
z = json.load(open(os.path.join(ROOT, 'stem', 'zinnen.json'))); z.update(SPEL)
json.dump(z, open(os.path.join(ROOT, 'stem', 'zinnen.json'), 'w'), ensure_ascii=False)
