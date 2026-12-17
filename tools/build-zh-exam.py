# Zafer Hoca YDS Deneme Sınavı 1 (ücretsiz kaynak, adı korunarak paylaşılabilir)
# content/zaferhoca/exam-lines.json + cevap anahtarı + çözüm ipuçları -> data/questions.json
import json, re, pathlib
L = [l for l in json.load(open('content/zaferhoca/exam-lines.json'))
     if not l.get('header') and 4 <= l['page'] <= 15]
KEY = ('C B A B B A A E B D A C A D C B B C E C A D B B A B E D D C A E C A B D C A B A '
       'E B D B E A D C E E B A C C E B E A C D D A B D C B D B A C E A E B C A C D C B').split()
assert len(KEY) == 80
def qtype(n):
    for a, b, t in [(1, 18, 'kelime-gramer'), (19, 23, 'cloze'), (24, 32, 'cumle-tamamlama'), (33, 36, 'soru-bulma'),
                    (37, 42, 'ceviri'), (43, 60, 'okuma'), (61, 64, 'yakin-anlam'), (65, 68, 'paragraf-tamamlama'),
                    (69, 72, 'durum'), (73, 76, 'diyalog'), (77, 80, 'anlam-bozan')]:
        if a <= n <= b: return t
# Kutulu parçalar: sol sütunda 51-55 girintili satırlar. "X. – Y. soruları aşağıdaki parçaya göre" başlığı aralığı verir.
JUNK = lambda l: (l['col'] == 0 and l['indent'] >= 56 and l['indent'] < 58) or (l['col'] == 1 and l['indent'] in (13, 23, 30, 38))
BOX = lambda l: l['col'] == 0 and 51 <= l['indent'] <= 55
passages, block, stream = {}, None, []
for l in L:
    if JUNK(l): continue
    if BOX(l):
        m = re.match(r'^(\d{1,2})\. – (\d{1,2})\. soruları aşağıdaki parçaya göre', l['text'])
        if m:
            block = {'range': (int(m[1]), int(m[2])), 'lines': []}; passages[block['range']] = block; continue
        if block is None or block.get('closed'):
            block = {'range': (19, 23) if l['page'] == 5 else None, 'lines': []}
            if block['range']: passages[block['range']] = block
        if l['text'] != 'cevaplayınız.': block['lines'].append(l['text'])
        continue
    if block: block['closed'] = True
    stream.append(l)
qs, cur, opt_indent = [], None, None
for l in stream:
    t, ind = l['text'], l['indent']
    m = re.match(r'^(\d{1,2})\.\s*(.*)$', t)
    seen = {q['n'] for q in qs}
    if m and 1 <= int(m[1]) <= 80 and int(m[1]) not in seen and (not qs or abs(int(m[1]) - max(seen)) <= 8):
        cur = {'n': int(m[1]), 'stem': [m[2]] if m[2] else [], 'options': []}
        qs.append(cur); opt_indent = None; continue
    m = re.match(r'^([A-E])\)\s*(.*)$', t)
    if cur and m and len(cur['options']) == 'ABCDE'.index(m[1]):
        cur['options'].append(m[2]); opt_indent = ind; continue
    if cur and cur['options'] and ind >= opt_indent + 12:
        cur['options'][-1] += ' ' + t; continue
    if cur and not cur['options']:
        cur['stem'].append(t); continue
    raise SystemExit(f'yerleştirilemeyen satır: p{l["page"]} {t!r}')
for q in qs:
    q['passage'] = next((b['lines'] for (a, z), b in passages.items() if a <= q['n'] <= z), [])
def join(lines):
    s = ' '.join(lines)
    return re.sub(r'\s+', ' ', re.sub(r'(\w)- (\w)', r'\1-\2', s)).strip()
# Çözüm ipuçları (sayfa 16-17)
tips = {}
txt = pathlib.Path('content/zaferhoca/exam-flow.txt').read_text(encoding='utf-8')
tip_part = txt[txt.find('Çözüm İpuçları'):]
for m in re.finditer(r'(\d{1,2})\. soru \(([A-E])\):\s*(.*?)(?=\n\s*\d{1,2}\. soru \(|\nÜcretsiz kaynak|\Z)', tip_part, re.S):
    tips[int(m[1])] = (m[2], re.sub(r'\s+', ' ', m[3]).strip())
out = []
qs.sort(key=lambda q: q['n'])
for q in qs:
    n = q['n']
    assert len(q['options']) == 5, (n, q['options'])
    ans = 'ABCDE'.index(KEY[n - 1])
    if n in tips: assert tips[n][0] == KEY[n - 1], (n, tips[n][0])
    stem = join(q['stem']) or f'({n}) numaralı boşluğa uygun ifade hangisidir?'
    item = {'id': f'zh1-{n:02d}', 'type': qtype(n), 'stem': stem, 'options': [join([o]) for o in q['options']],
            'answer': ans, 'src': 'Zafer Hoca YDS Deneme Sınavı 1'}
    if q['passage']: item['passage'] = join(q['passage'])
    if n in tips: item['exp'] = tips[n][1]
    if item['type'] == 'diyalog': item['stem'] = re.sub(r' (?=[A-Z][a-z]+: )', '\n', item['stem'])
    out.append(item)
assert len(out) == 80, len(out)
json.dump(out, open('data/questions.json', 'w'), ensure_ascii=False, indent=0)
print(len(out), 'questions,', len(tips), 'tips,', sum('passage' in q for q in out), 'with passage')
