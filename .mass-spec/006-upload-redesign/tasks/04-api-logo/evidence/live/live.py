#!/usr/bin/env python3
"""Live checks of 04-api-logo scenarios against the API on port 4100 (throwaway DB, compose bucket)."""
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
API = 'http://localhost:4100/api/v1'
S3 = 'http://localhost:9000/template-nest-ai-images'
IMG = os.path.join(D, '..')
ids = dict(l.strip().split('=') for l in open(os.path.join(D, 'ids.env')))
fails = []

def curl(method, url, who=None, image=None, body=None):
    cmd = ['curl', '-s', '-o', '/tmp/claude-1000/s/497402480842/scratchpad/live/body', '-D', '/tmp/claude-1000/s/497402480842/scratchpad/live/hdr',
           '-w', '%{http_code}', '-X', method, url]
    if who: cmd += ['-b', os.path.join(D, who + '.jar')]
    if image: cmd += ['-F', f'image=@{os.path.join(IMG, image)};type=image/png']
    if body is not None: cmd += ['-H', 'content-type: application/json', '--data', json.dumps(body)]
    status = int(subprocess.run(cmd, capture_output=True, text=True).stdout)
    raw = open(os.path.join(D, 'body'), 'rb').read()
    hdr = open(os.path.join(D, 'hdr')).read()
    try: data = json.loads(raw)
    except Exception: data = None
    print(f'{method} {url.replace(API, "/api/v1")} as {who} -> {status} {json.dumps(data)[:260] if data is not None else ""}')
    return status, data, hdr

def check(label, ok):
    print(('  OK  ' if ok else '  FAIL ') + label)
    if not ok: fails.append(label)

def get_status(url):
    s = int(subprocess.run(['curl', '-s', '-o', '/dev/null', '-w', '%{http_code}', url], capture_output=True, text=True).stdout)
    print(f'GET {url} (no session) -> {s}')
    return s

def logo_of(org, who='ana'):
    return curl('GET', f'{API}/organizations/{org}', who)[1]['logoUrl']

ACME, BETA, SOLO, LIA = ids['ACME'], ids['BETA'], ids['SOLO'], ids['LIAORG']
sc = sys.argv[1]
if sc == 'CA-19':
    s, b, _ = curl('PUT', f'{API}/organizations/{ACME}/logo', 'caio', 'square.png')
    check('200', s == 200)
    check('logoUrl starts with S3_PUBLIC_URL and ends in .webp', b['logoUrl'].startswith(S3 + '/') and b['logoUrl'].endswith('.webp'))
    check('role admin, the organization', b['role'] == 'admin' and b['id'] == ACME and b['name'] == 'Acme')
    check('the file is served', get_status(b['logoUrl']) == 200)
elif sc == 'CA-20':
    s, b, _ = curl('PUT', f'{API}/organizations/{ACME}/logo', 'ana', 'wide.png')
    check('200', s == 200)
    out = subprocess.run(['node', '-e', '''
const sharp=require("sharp");(async()=>{const r=await fetch(process.argv[1]);const buf=Buffer.from(await r.arrayBuffer());
const m=await sharp(buf).metadata();const {data}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const row=y=>[...new Set(Array.from({length:256},(_,x)=>data[(y*256+x)*4+3]))];
console.log(JSON.stringify({format:m.format,width:m.width,height:m.height,top:row(0),bottom:row(255),middle:row(128)}));})()''', b['logoUrl']],
        capture_output=True, text=True, cwd='/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/006-upload-redesign/04-api-logo/apps/api')
    print(out.stdout.strip(), out.stderr.strip())
    m = json.loads(out.stdout)
    check('webp 256x256', (m['format'], m['width'], m['height']) == ('webp', 256, 256))
    check('top and bottom rows transparent', m['top'] == [0] and m['bottom'] == [0])
    check('middle row opaque edge to edge', m['middle'] == [255])
elif sc == 'CA-21':
    before = logo_of(ACME)
    for method, img in (('PUT', 'square.png'), ('DELETE', None)):
        s, b, _ = curl(method, f'{API}/organizations/{ACME}/logo', 'duda', img)
        check(f'{method} 403 forbidden', s == 403 and b['type'] == '/problems/forbidden')
    check('logoUrl unchanged', logo_of(ACME) == before)
elif sc == 'CA-22':
    s, b, _ = curl('PUT', f'{API}/organizations/{ACME}/logo', 'eva', 'square.png')
    check('404 organization_not_found', s == 404 and b['type'] == '/problems/organization_not_found')
elif sc == 'CA-23':
    curl('PUT', f'{API}/organizations/{ACME}/logo', 'ana', 'square.png')
    url = logo_of(ACME)
    check('Acme has a logo', url is not None and get_status(url) == 200)
    s, _, _ = curl('DELETE', f'{API}/organizations/{ACME}/logo', 'ana')
    check('204', s == 204)
    check('GET organization logoUrl null', logo_of(ACME) is None)
    check('the logo URL answers 404', get_status(url) == 404)
elif sc == 'CA-25':
    curl('PUT', f'{API}/organizations/{ACME}/logo', 'ana', 'square.png')
    s, lst, _ = curl('GET', f'{API}/organizations', 'duda')
    in_list = [o['logoUrl'] for o in lst['items'] if o['id'] == ACME]
    one = logo_of(ACME, 'duda')
    check('same non-null logoUrl in the list and the detail', one is not None and in_list == [one])
elif sc == 'CA-26':
    s, b, _ = curl('PUT', f'{API}/users/me/photo', 'solo', 'square.png'); photo = b['photoUrl']
    s, b, _ = curl('PUT', f'{API}/organizations/{SOLO}/logo', 'solo', 'square.png'); logo = b['logoUrl']
    check('both files served before', get_status(photo) == 200 and get_status(logo) == 200)
    s, _, _ = curl('DELETE', f'{API}/users/me', 'solo', body={'password': 'correct horse battery'})
    check('204', s == 204)
    check('photo URL 404', get_status(photo) == 404)
    check('Solo logo URL 404', get_status(logo) == 404)
elif sc == 'CA-27':
    s, b, _ = curl('PUT', f'{API}/organizations/{BETA}/logo', 'ana', 'square.png'); logo = b['logoUrl']
    check('logo served before', get_status(logo) == 200)
    s, _, _ = curl('DELETE', f'{API}/organizations/{BETA}', 'ana')
    check('204', s == 204)
    check('logo URL 404', get_status(logo) == 404)
elif sc == 'CA-12':
    for i in range(10):
        if i % 2 == 0: s, _, _ = curl('PUT', f'{API}/users/me/photo', 'lia', 'square.png')
        else: s, _, _ = curl('PUT', f'{API}/organizations/{LIA}/logo', 'lia', 'square.png')
        check(f'upload {i+1} 200', s == 200)
    s, b, h = curl('PUT', f'{API}/organizations/{LIA}/logo', 'lia', 'square.png')
    ra = [l for l in h.splitlines() if l.lower().startswith('retry-after')]
    print('  ' + (ra[0] if ra else 'no Retry-After'))
    check('11th: 429 too_many_requests with Retry-After', s == 429 and b['type'] == '/problems/too_many_requests' and bool(ra))
    # leave the bucket clean
    curl('DELETE', f'{API}/users/me/photo', 'lia'); curl('DELETE', f'{API}/organizations/{LIA}/logo', 'lia')
print('RESULT:', 'FAIL ' + '; '.join(fails) if fails else 'all checks passed')
sys.exit(1 if fails else 0)
