"""Zoals stem-maken.py, maar ± 20 zinnen per Runway-opdracht (eleven_v4, [pause] ertussen) en daarna losknippen op de stiltes.
Gebruik: python3 stem-reeks.py test | alles      (daglimiet Runway: 50 opdrachten per model)"""
import json, os, re, subprocess, sys, time, urllib.request
sys.argv_saved = sys.argv; sys.argv = ['x']
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stem-maken.py')).read()
g = {'__file__': os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stem-maken.py'), '__name__': 'lib'}
exec(src, g)
sys.argv = sys.argv_saved
ROOT, call, lines, voice_ids = g['ROOT'], g['call'], g['lines'], g['voice_ids']
OUT = os.path.join(ROOT, 'stem-v4')


def tts(text, vid):
    body = {'model': 'eleven_v4', 'promptText': text, 'voice': {'type': 'custom', 'id': vid}, 'languageCode': 'nl', 'stability': 0.55, 'speed': 0.95, 'seed': 7}
    task = call('POST', '/text_to_speech', body)
    while (s := call('GET', f"/tasks/{task['id']}"))['status'] in ('PENDING', 'RUNNING', 'THROTTLED'): time.sleep(2)
    if s['status'] != 'SUCCEEDED': raise RuntimeError(s.get('failure') or s['status'])
    return urllib.request.urlopen(s['output'][0], timeout=60).read()


def split(raw, keys, hero):
    src = os.path.join(OUT, f'_{hero}_{keys[0]}.src'); open(src, 'wb').write(raw)
    log = subprocess.run(['ffmpeg', '-i', src, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    gaps = sorted([(e - s, (s + e) / 2) for s, e in zip(st, en) if s > 0.05], reverse=True)
    if len(gaps) < len(keys) - 1: return f'te weinig stiltes ({len(gaps)} voor {len(keys)} zinnen)'
    cuts = sorted(m for _, m in gaps[:len(keys) - 1])
    edges = [0] + cuts + [None]
    os.makedirs(os.path.join(OUT, hero), exist_ok=True)
    for k, a, b in zip(keys, edges, edges[1:]):
        dst = os.path.join(OUT, hero, k + '.mp3')
        cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', str(a)] + (['-to', str(b)] if b else []) + ['-i', src, '-af',
               'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16',
               '-ac', '1', '-ar', '44100', '-b:a', '64k', dst]
        subprocess.run(cmd, check=True)
    os.remove(src)
    return 'ok'


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'test'
    L = lines(); ids = voice_ids(); keys = list(L)
    batches = [keys[i:i + 25] for i in range(0, len(keys), 25)]
    if mode == 'test': batches = [['q-7x8', 'r-7x8', 'qd-6x4', 'rd-6x4', 'p0', 'p9', 'p10', 'q-9x9', 'r-9x9', 'p12']]
    for hero in ['bonno', 'lettie']:
        for b in batches:
            if all(os.path.exists(os.path.join(OUT, hero, k + '.mp3')) for k in b): continue
            for attempt in range(3):
                try:
                    raw = tts(' [pause] '.join(L[k] for k in b), ids[hero])
                    r = split(raw, b, hero)
                except Exception as e:  # noqa: BLE001
                    r = f'FOUT {e}'
                    if '429' in r: sys.exit('Daglimiet bereikt; morgen verder met dezelfde opdracht.')
                print(hero, b[0], '…', b[-1], r, flush=True)
                if r == 'ok': break
    print('klaar')


if __name__ == '__main__':
    main()
