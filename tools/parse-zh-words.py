# content/zaferhoca/words.txt (pdftotext -layout çıktısı) -> sözlük satırları
import re, json, sys, pathlib
rows, cur = [], None
for line in pathlib.Path('content/zaferhoca/words.txt').read_text(encoding='utf-8').splitlines():
    m = re.match(r'^\s{0,8}(\d{1,4})\s{2,}(\S.*?)\s{2,}(\S.*?)\s{2,}(\S.*?)\s*$', line)
    if m:
        cur = {'n': int(m[1]), 'en': m[2].strip(), 'say': m[3].strip(), 'tr': m[4].strip()}
        rows.append(cur); continue
    m = re.match(r'^\s{40,}(\S.*?)\s*$', line)
    if cur and m and not re.search(r'zaferhoca|Ücretsiz|Tekrar', line):
        cur['tr'] += ' ' + m[1]
    elif line.strip() == '':
        pass
    else:
        cur = None
json.dump(rows, sys.stdout, ensure_ascii=False)
