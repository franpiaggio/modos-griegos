# Convierte all.json (extract.py) en v8/hojas.js: tablaturas de las hojas del autor, listas para ver y escuchar.
import json
import sys

src, dst = sys.argv[1], sys.argv[2]
d = json.load(open(src))
# Hojas que son diagramas de posiciones (sin tablatura): se muestran con las figuras de figuras.js
POS = {
    'posiciones-de-escalas-1-escala-pentatonica-posiciones': {'pos': 'penta'},
    'posiciones-de-escalas-2-escala-de-blues-posiciones': {'pos': 'blues'},
    'posiciones-de-escalas-3-escala-pentatonica-mixolidia-posiciones': {'pos': 'mixo'},
    '1-posiciones-de-escala-mayor-y-menor-escala-mayor-y-menor': {'pos': 'mayor'},
    '2-posiciones-escala-menor-armonica-escala-menor-armonica': {'pos': 'armonica'},
}
for n in range(1, 8):
    POS[f'1-posiciones-de-escala-mayor-y-menor-escala-mayor-posicion{n}'] = {'pos': 'mayor', 'i': n - 1}

def segments(toks):
    # las indicaciones largas (encabezados de un pasaje) abren un renglón propio con su título
    out = [{'h': '', 't': []}]
    for t in toks:
        if t.startswith('!') and len(t) > 17:
            txt = t[1:].replace('_', ' ')
            if out[-1]['t'] and any(x[0] not in '|!' for x in out[-1]['t']):
                out.append({'h': txt, 't': []})
            else:
                out[-1]['h'] = (out[-1]['h'] + ' · ' + txt).strip(' ·')
            continue
        if t == '|' and not out[-1]['t']:
            continue
        out[-1]['t'].append(t)
    return [{'h': o['h'], 'tab': ' '.join(o['t']).rstrip(' |')} for o in out if any(x[0] not in '|!' for x in o['t'])]

res = {}
for k, v in d.items():
    if k in POS:
        res[k] = {**POS[k], 'np': len(v['pages'])}
        continue
    pages = [[seg for sysm in pg['systems'] for seg in segments(sysm)] for pg in v['pages']]
    pages = [p for p in pages if p]
    if pages:
        res[k] = {'pages': pages, 'np': len(v['pages'])}
        sub = v['pages'][0].get('title', '')
        if sub:
            res[k]['sub'] = sub
for k in POS:
    res.setdefault(k, POS[k])

lines = ['// Tablaturas de las hojas PDF del autor (Sebastián "Teté" Gallardo), transcriptas de los PDF por', '// tools/hojas-extract.py + tools/hojas-to-js.py (posición de cada número de traste sobre las seis líneas de la tablatura).', '// Cada hoja: pages -> renglones { h: encabezado, tab: formato de tecnica-tab.js }. Las hojas de posiciones', '// (diagramas sin tablatura) apuntan a las figuras de figuras.js: { pos: tipo, i: posición }. np = páginas del PDF.', 'export const HOJAS = {']
for k in sorted(res):
    lines.append(f'  {json.dumps(k)}: {json.dumps(res[k], ensure_ascii=False)},')
lines.append('};')
lines.append('export const hojaOf = (id) => HOJAS[id] || null;')
open(dst, 'w').write('\n'.join(lines) + '\n')
print(len(res), 'hojas;', sum(1 for v in res.values() if 'pos' in v), 'de posiciones')
