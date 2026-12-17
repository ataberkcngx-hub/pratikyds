# Zafer Hoca deneme PDF'i -> satır listesi (JSON). Sütunlar ayrı okunur; boşluk çizgileri "----" olur;
# iki sütuna yayılan yönerge bantları ayrı satır olarak çıkar. Her satır: {page, col, indent, y, text}
import sys, json, pdfplumber

def lines_of(items):
    items.sort(key=lambda i: (i['y'], i['x0']))
    lines = []
    for it in items:
        if lines and abs(lines[-1][-1]['y'] - it['y']) < 4: lines[-1].append(it)
        else: lines.append([it])
    return [sorted(l, key=lambda i: i['x0']) for l in lines]

pdf = pdfplumber.open(sys.argv[1])
out = []
for pno, page in enumerate(pdf.pages):
    W, H = page.width, page.height
    body = page.crop((0, 40, W, H - 45))
    words = [dict(x0=w['x0'], x1=w['x1'], y=w['bottom'], text=w['text']) for w in body.extract_words(x_tolerance=1.5)]
    words += [dict(x0=r['x0'], x1=r['x1'], y=r['top'], text='----')
              for r in body.rects if r['bottom'] - r['top'] < 1.2 and 20 < r['x1'] - r['x0'] < 60]
    # iki sütunu kesen satırlar (yönergeler): sol sütundan başlayıp ortayı geçen kelime dizileri
    bands = []
    for ln in lines_of(list(words)):
        txt = ' '.join(i['text'] for i in ln)
        if 'sorularda' in txt:
            bands.append((ln[0]['y'] - 3, ln[0]['y'] + 3, txt))
    def in_band(i): return any(a <= i['y'] <= b for a, b, _ in bands)
    for a, b, txt in bands:
        out.append(dict(page=pno + 1, col=0, indent=0, y=a, text=txt, header=True))
    for col, (c0, c1) in enumerate(((0, W / 2), (W / 2, W))):
        items = [i for i in words if c0 <= i['x0'] < c1 and not in_band(i)]
        for ln in lines_of(items):
            out.append(dict(page=pno + 1, col=col, indent=round(ln[0]['x0'] - c0), y=round(ln[0]['y']),
                            text=' '.join(i['text'] for i in ln)))
out.sort(key=lambda l: (l['page'], l['col'] if not l.get('header') else -1, l['y']))
json.dump(out, sys.stdout, ensure_ascii=False, indent=0)
