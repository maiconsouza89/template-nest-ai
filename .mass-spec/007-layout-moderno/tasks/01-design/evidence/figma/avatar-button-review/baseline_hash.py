# FNV-1a 32 of the sorted rows "id\tname\tfeature\tflow" of flows/frames.tsv, per page:
# the same hash that hash_frames.js computes in Figma over the frames of before.
import sys
def fnv(s):
    h = 0x811c9dc5
    for ch in s:  # JS charCodeAt: UTF-16 code units; all chars here are BMP
        h ^= ord(ch); h = (h * 0x01000193) & 0xffffffff
    return '%08x' % h
rows = {}
for i, l in enumerate(open(sys.argv[1], encoding='utf-8')):
    if i == 0: continue
    p = l.rstrip('\n').split('\t')
    rows.setdefault(p[0], []).append('\t'.join(p[1:]))
for k, v in rows.items():
    print(k, len(v), fnv('\n'.join(sorted(v, key=lambda s: s.encode('utf-16-be')))))
