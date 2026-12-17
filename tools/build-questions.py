# content/q-*.txt -> data/questions.json  (satır: tür|soru|A;B;C;D;E|doğru harf|açıklama)
import json, glob, pathlib
order = ['kelime1', 'kelime2', 'zaman', 'baglac', 'edat', 'diger']
out = []
for name in order:
    for line in pathlib.Path(f'content/q-{name}.txt').read_text(encoding='utf-8').splitlines():
        if not line.strip(): continue
        typ, stem, opts, ans, exp = line.split('|')
        out.append({'id': f'q{len(out)+1:03d}', 'type': typ, 'stem': stem,
                    'options': [o.strip() for o in opts.split(';')], 'answer': 'ABCDE'.index(ans.strip()), 'exp': exp.strip()})
pathlib.Path('data/questions.json').write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding='utf-8')
print(len(out), 'questions')
