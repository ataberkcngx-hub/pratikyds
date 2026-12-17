# Kelime destesi: Zafer Hoca "YDS ve YÖKDİL Çıkmış Kelimeler Modülü" (ücretsiz kaynak, adı korunarak paylaşılabilir).
# content/zaferhoca/words.txt (pdftotext -layout) -> data/words.json
# Daha önce uygulamada olan kelimeler eski id'lerini (w###) ve örnek cümlelerini korur; ilerleme kaybolmaz.
import json, re, pathlib, subprocess, sys
rows = json.loads(subprocess.run([sys.executable, 'tools/parse-zh-words.py'], capture_output=True, text=True, check=True).stdout)
zh = []
for r in rows:
    if r['n'] != len(zh) + 1: break
    zh.append(r)
old = {}
for f in sorted(pathlib.Path('content').glob('words*.txt')):
    for line in f.read_text(encoding='utf-8').splitlines():
        if line.strip():
            wid, en, tr, syn, ex = line.split('|')
            old[en.strip().lower()] = {'id': wid, 'ex': ex.strip(), 'syn': [s.strip() for s in syn.split(';') if s.strip()]}
FIX = {'Concept': ('Kavram, Genel Fikir, Düşünce, Anlayış', 'The concept of freedom differs from culture to culture.')}
out = []
for r in zh:
    en = r['en'][0].lower() + r['en'][1:] if r['en'][1:].islower() or ' ' in r['en'] else r['en']
    en = en if not en[:1].isupper() else en[0].lower() + en[1:]
    tr, ex = re.sub(r'\s+', ' ', r['tr']).strip(), None
    if r['en'] in FIX: tr, ex = FIX[r['en']]
    w = {'id': f"z{r['n']:04d}", 'en': en, 'tr': tr, 'say': r['say'], 'src': 'zh'}
    o = old.get(en.lower())
    if o:
        w['id'] = o['id']; w['ex'] = o['ex']; w['syn'] = o['syn']
    elif ex:
        w['ex'] = ex
    out.append(w)
pathlib.Path('data/words.json').write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding='utf-8')
print(len(out), 'words,', sum(1 for w in out if w['id'].startswith('w')), 'kept old ids')
