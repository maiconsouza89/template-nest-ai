# Compara a leitura do Figma desta verificação com a da rodada 02 e com o report.md, por checksum djb2
# da lista ordenada "id\tnome" (o mesmo cálculo roda no Figma, em checksum.js).
import json, sys
def djb2(s):
    h = 5381
    for ch in s.encode('utf-16-le').decode('utf-16-le'):
        h = ((h * 33) ^ ord(ch)) & 0xFFFFFFFF
    return h
out = {}
for p in ['desktop', 'mobile']:
    d = json.load(open(f'base-{p}.json'))
    d.pop('154:7', None)
    lines = sorted(f'{k}\t{v}' for k, v in d.items())
    s = '\n'.join(lines)
    out[p] = {'count': len(lines), 'len': len(s), 'djb2': djb2(s)}
rep = dict(l.rstrip('\n').split('\t') for l in open('report-ids.tsv'))
allb = {**json.load(open('base-desktop.json')), **json.load(open('base-mobile.json'))}
out['report'] = {'ids': len(rep), 'notInBase': [k for k in rep if k not in allb], 'nameDiff': [(k, rep[k], allb[k]) for k in rep if k in allb and allb[k] != rep[k]]}
print(json.dumps(out, ensure_ascii=False, indent=1))
