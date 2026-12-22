# FNV-1a 32-bit of the sorted "id\tname" lines of the round-02 frame lists, the same
# hash check_screens.js computes over the frames it finds in the flow sections.
import sys
def fnv(s):
    h = 0x811c9dc5
    for ch in s.encode('utf-16-le').decode('utf-16-le'):
        for unit in ([ord(ch)] if ord(ch) < 0x10000 else []):
            h ^= unit; h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')
for path in sys.argv[1:]:
    rows = []
    for line in open(path, encoding='utf-8').read().splitlines()[1:]:
        c = line.split('\t')
        if c[1] == 'Conventions': continue
        rows.append(c[0] + '\t' + c[1])
    rows.sort()
    print(path, len(rows), fnv('\n'.join(rows)))
