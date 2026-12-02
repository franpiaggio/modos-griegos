# Uso: python3 tools/hojas-extract.py material/ hojas.json && python3 tools/hojas-to-js.py hojas.json hojas.js
# Extrae la tablatura de las hojas PDF del autor (exportadas desde un editor de partituras):
# las líneas del pentagrama de tablatura salen del SVG (pdftocairo) y los números de traste del texto (pdftotext -bbox).
# Salida: JSON { id: { pages: [[sistema, ...]], warn: [...] } }, cada sistema = lista de tokens del formato de
# tecnica-tab.js ("5-3", "[6-5,4-7]", "|", "!Posición_1", "h3-7", "p3-5").
import html
import json
import os
import re
import subprocess
import sys

MAT = sys.argv[1]          # carpeta material/
OUT = sys.argv[2]          # archivo JSON de salida
ONLY = sys.argv[3] if len(sys.argv) > 3 else None

GLYPHS = set('œ&°¢⁄ÓÔ∑ŒÏÍ‰Ó¿Ò‹›Ú…•∫ﬂ‡°·‚—')
MATRIX = re.compile(r'matrix\(([^)]*)\)')
PATH = re.compile(r'<path([^>]*)/?>')
D_LINE = re.compile(r'd="M ([-\d.]+) ([-\d.]+) L ([-\d.]+) ([-\d.]+) "')
WORD = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>')


def run(*a):
    return subprocess.run(a, capture_output=True, text=True, check=True).stdout


def pages_of(pdf):
    m = re.search(r'Pages:\s+(\d+)', run('pdfinfo', pdf))
    return int(m.group(1)) if m else 1


def lines_of(pdf, page, tmp):
    run('pdftocairo', '-svg', '-f', str(page), '-l', str(page), pdf, tmp)
    svg = open(tmp, encoding='utf-8').read()
    hs, vs = [], []
    for m in PATH.finditer(svg):
        attrs = m.group(1)
        d = D_LINE.search(attrs)
        if not d:
            continue
        x1, y1, x2, y2 = map(float, d.groups())
        t = MATRIX.search(attrs)
        a, b, c, dd, e, f = (map(float, t.group(1).split(',')) if t else (1, 0, 0, 1, 0, 0))
        X1, Y1 = a * x1 + c * y1 + e, b * x1 + dd * y1 + f
        X2, Y2 = a * x2 + c * y2 + e, b * x2 + dd * y2 + f
        if abs(Y1 - Y2) < 0.05 and abs(X2 - X1) > 60:
            hs.append((round(Y1, 2), min(X1, X2), max(X1, X2)))
        elif abs(X1 - X2) < 0.05 and abs(Y2 - Y1) > 8:
            vs.append((round(X1, 2), min(Y1, Y2), max(Y1, Y2)))
    return hs, vs


def staves(hs):
    # líneas únicas por altura, agrupadas en pentagramas de separación constante
    ys = {}
    for y, x1, x2 in hs:
        k = round(y, 1)
        lo, hi = ys.get(k, (x1, x2))
        ys[k] = (min(lo, x1), max(hi, x2))
    keys = sorted(ys)
    groups, cur = [], []
    for y in keys:
        if cur and len(cur) >= 2 and abs((y - cur[-1]) - (cur[-1] - cur[-2])) > 0.4:
            groups.append(cur); cur = []
        elif cur and len(cur) == 1 and (y - cur[-1]) > 14:
            groups.append(cur); cur = []
        cur.append(y)
    if cur:
        groups.append(cur)
    out = []
    for g in groups:
        # un grupo puede juntar dos pentagramas contiguos con la misma separación; se cortan de a 6 si hace falta
        if len(g) in (5, 6):
            out.append({'ys': g, 'x1': min(ys[y][0] for y in g), 'x2': max(ys[y][1] for y in g), 'tab': len(g) == 6})
    return out


def words_of(pdf, page):
    xml = run('pdftotext', '-bbox', '-f', str(page), '-l', str(page), pdf, '-')
    return [(float(a), float(b), float(c), float(d), html.unescape(t)) for a, b, c, d, t in WORD.findall(xml)]


def split_number(t):
    # números de traste pegados ("1012" -> 10, 12)
    if not t.isdigit():
        return None
    if int(t) <= 24:
        return [t]
    out, i = [], 0
    while i < len(t):
        two = t[i:i + 2]
        if len(two) == 2 and two[0] in '12' and int(two) <= 24 and not (len(t) - i == 3):
            out.append(two); i += 2
        else:
            out.append(t[i]); i += 1
    return out


ACC = {'Posicion': 'Posición', 'Posiciones': 'Posiciones', 'Jonico': 'Jónico', 'Dorico': 'Dórico', 'Eolico': 'Eólico',
       'tonica': 'tónica', 'Tonica': 'Tónica', 'Tonicas': 'Tónicas', 'Pentatonica': 'Pentatónica', 'cromaticos': 'cromáticos',
       'digitacion': 'digitación', 'Combinacion': 'Combinación', 'septima': 'séptima', 'Tetradas': 'Tétradas',
       'Triadas': 'Tríadas', 'triadas': 'tríadas', 'posicion': 'posición', 'Arpegios': 'Arpegios'}
JUNK = re.compile(r'^([≥≤#nb˙™jJwœ:;“”\uf0de]+|œj|[0-9])$')


def chord(w):
    # cifrados en la fuente musical del editor: Œ„Š = maj, ‹ = m, © = #, ¨ = b, º = dim, Ø/ø = m7b5
    w = w.replace('Œ„Š7', '7M').replace('Œ„Š', 'maj').replace('‹', 'm').replace('©', '#').replace('¨', 'b')
    w = w.replace('º7', 'dim7').replace('º', 'dim').replace('Ø7', 'm7b5').replace('ø7', 'm7b5').replace('ø', 'm7b5')
    return w.replace('m7(b5)', 'm7b5')


def clean(txt, digits=False):
    txt = txt.replace('(b 5)', '(b5)').replace('(b · 5)', '(b5)')
    out = []
    for part in txt.split(' · '):
        ws = []
        for w in part.split():
            if JUNK.match(w) and not (w.isdigit() and (digits or (ws and ws[-1] in ('Posición', 'Posiciones', 'Tonalidad')))):
                continue
            w = ACC.get(w, w)
            ws.append(chord(w))
        if ws:
            out.append(' '.join(ws))
    return ' · '.join(dict.fromkeys(out))


def extract(pdf, tmp):
    res, warn = [], []
    for p in range(1, pages_of(pdf) + 1):
        hs, vs = lines_of(pdf, p, tmp)
        allst = staves(hs)
        tabs = [x for x in allst if x['tab']]
        words = words_of(pdf, p)
        # encabezado de la hoja (título, subtítulo, autor): todo lo que está bien arriba del primer pentagrama
        head_y = (min(x['ys'][0] for x in allst) - 30) if allst else 45
        systems = []
        for si, st in enumerate(tabs):
            ys = st['ys']
            gap = (ys[-1] - ys[0]) / 5
            top = tabs[si - 1]['ys'][-1] if si else 0
            evs = []
            anns = []
            for x1, y1, x2, y2, t in words:
                cy = (y1 + y2) / 2
                if not (st['x1'] - 2 <= x1 <= st['x2'] + 2):
                    continue
                if ys[0] - gap * 0.6 <= cy <= ys[-1] + gap * 0.6:
                    t2 = t.strip('()')
                    nums = split_number(t2)
                    if nums is None and t2 in ('H', 'P'):
                        anns.append({'x': (x1 + x2) / 2, 'y': cy, 't': t2, 'lig': True})
                        continue
                    if nums is None:
                        if t2 and not set(t2) <= GLYPHS and t2 not in ('T', 'A', 'B', 'TAB'):
                            warn.append(f'p{p} s{si + 1}: texto en la tablatura «{t}»')
                        continue
                    s = round((cy - ys[0]) / gap) + 1
                    if abs(cy - (ys[0] + (s - 1) * gap)) > gap * 0.35:
                        warn.append(f'p{p} s{si + 1}: «{t}» lejos de la línea')
                    if len(nums) > 1:
                        warn.append(f'p{p} s{si + 1}: «{t}» separado en {nums}')
                    w = (x2 - x1) / len(t2)
                    xx = x1
                    for n in nums:
                        evs.append({'x': xx + w * len(n) / 2, 's': s, 'f': int(n), 'ghost': t.startswith('(')})
                        xx += w * len(n)
                elif t in ('H', 'P') and ys[-1] < cy <= ys[-1] + gap * 3.2:
                    # ligado escrito debajo de la tablatura
                    anns.append({'x': (x1 + x2) / 2, 'y': cy, 't': t, 'lig': True})
                elif t in ('H', 'P') and si and cy <= top + gap * 3.2:
                    continue  # es del renglón de arriba
                elif max(top, head_y) < cy < ys[0] - gap * 0.6:
                    if t and not set(t) <= GLYPHS and not re.fullmatch(r'[=♩]+', t) and 'Gallardo' not in t and 'Teté' not in t and t != 'Sebastian':
                        anns.append({'x': x1, 'y': cy, 't': t})
            # barras: verticales que cubren la tablatura
            bars = sorted({round(x, 1) for x, a, b in vs if a <= ys[0] + 0.5 and b >= ys[-1] - 0.5 and st['x1'] + 6 < x < st['x2'] - 1})
            evs.sort(key=lambda e: e['x'])
            # notas simultáneas (misma x) = acorde
            cols = []
            for e in evs:
                if cols and abs(cols[-1]['x'] - e['x']) < 2.2:
                    cols[-1]['n'].append(e)
                else:
                    cols.append({'x': e['x'], 'n': [e]})
            # anotaciones: palabras de un mismo renglón juntas, pegadas a la columna siguiente
            anns.sort(key=lambda a: (round(a['y']), a['x']))
            phrases = []
            for a in anns:
                if a.get('lig'):
                    phrases.append({'x': a['x'], 'x2': a['x'], 'y': a['y'], 't': a['t'], 'lig': True}); continue
                if phrases and not phrases[-1].get('lig') and abs(phrases[-1]['y'] - a['y']) < 3 and a['x'] - phrases[-1]['x2'] < 12:
                    phrases[-1]['t'] += ' ' + a['t']; phrases[-1]['x2'] = a['x'] + 6 * len(a['t'])
                else:
                    phrases.append({'x': a['x'], 'x2': a['x'] + 6 * len(a['t']), 'y': a['y'], 't': a['t']})
            toks = []
            bi = 0
            tech = {}
            ann_at = {}
            for ph in phrases:
                t = ph['t'].strip()
                if re.fullmatch(r'[\d\s]+', t):
                    continue  # digitación suelta del pentagrama
                if t in ('let ring', 'P.M.', 'PM') or len(t) > 40:
                    pass
                # una marca de ligado va entre dos notas: afecta a la que sigue
                target = next((i for i, c in enumerate(cols) if c['x'] > ph['x']), None) if ph.get('lig') else (min(range(len(cols)), key=lambda i: abs(cols[i]['x'] - ph['x'] - 3)) if cols else None)
                if target is None:
                    continue
                if ph.get('lig') or t in ('H', 'P', 'h', 'p'):
                    # ligado: la marca va entre dos notas, afecta a la que sigue
                    tech[target] = t.lower()
                elif t in ('sl.', 'S', 'sl'):
                    tech[target] = '/'
                else:
                    ann_at.setdefault(target, []).append(t)
            for i, c in enumerate(cols):
                while bi < len(bars) and bars[bi] < c['x']:
                    if toks and toks[-1] != '|':
                        toks.append('|')
                    bi += 1
                if i in ann_at:
                    txt = clean(' · '.join(ann_at[i]))
                    if txt:
                        toks.append('!' + '_'.join(txt.split()))
                ns = sorted(c['n'], key=lambda e: e['s'])
                if len(ns) == 1:
                    pre = tech.get(i, '')
                    if pre == '/' and toks:
                        prev = next((t for t in reversed(toks) if re.match(r'^[hp/\\]?\d-\d+$', t)), None)
                        pre = '/' if prev and int(prev.split('-')[1]) <= ns[0]['f'] else '\\'
                    toks.append(f"{pre}{ns[0]['s']}-{ns[0]['f']}")
                else:
                    toks.append('[' + ','.join(f"{e['s']}-{e['f']}" for e in ns) + ']')
            if toks and toks[-1] == '|':
                toks.pop()
            if toks:
                systems.append(toks)
        if not tabs:
            warn.append(f'p{p}: sin tablatura')
        title = clean(' '.join(t for x1, y1, x2, y2, t in words if (y1 + y2) / 2 < head_y and 'Gallardo' not in t and 'Teté' not in t and t != 'Sebastian'), digits=True)
        res.append({'title': title, 'systems': systems})
    return res, warn


def main():
    out = {}
    tmp = os.path.join(os.path.dirname(OUT), '_page.svg')
    for cap in sorted(os.listdir(MAT)):
        d = os.path.join(MAT, cap)
        if not os.path.isdir(d):
            continue
        for f in sorted(os.listdir(d)):
            if not f.endswith('.pdf'):
                continue
            mid = f[:-4]
            if ONLY and ONLY not in mid:
                continue
            pages, warn = extract(os.path.join(d, f), tmp)
            out[mid] = {'cap': cap, 'pages': pages, 'warn': warn}
            n = sum(len([t for t in s if t[0] not in '|!']) for pg in pages for s in pg['systems'])
            print(f'{cap}/{mid}: {len(pages)} pág, {sum(len(pg["systems"]) for pg in pages)} sistemas, {n} eventos, {len(warn)} avisos')
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=1)


main()
