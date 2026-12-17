# content/words*.txt -> data/words.json  (satır: id|en|tr|syn1;syn2|örnek — id sabittir, satır sırası değişse de ilerleme doğru kelimede kalır)
import json, glob, pathlib
out = []
for f in sorted(glob.glob('content/words*.txt')):
    for line in pathlib.Path(f).read_text(encoding='utf-8').splitlines():
        if not line.strip(): continue
        wid, en, tr, syn, ex = line.split('|')
        out.append({'id': wid.strip(), 'en': en.strip(), 'tr': tr.strip(),
                    'syn': [s.strip() for s in syn.split(';') if s.strip()], 'ex': ex.strip()})
pathlib.Path('data').mkdir(exist_ok=True)
pathlib.Path('data/words.json').write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding='utf-8')
print(len(out), 'words')
