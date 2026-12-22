// Read-only. __PAGE__ = '22:5' or '22:6'. FNV-1a of the sorted rows "id\tname\tfeature\tflow" of the
// frames whose id is not in NEW (the frames step 14 adds), to compare with baseline_hash.out.
const NEW = ['551:32820', '551:33000', '553:2855'];
const page = await figma.getNodeByIdAsync('__PAGE__');
await figma.setCurrentPageAsync(page);
const now = [];
for (const top of page.children) if (top.type === 'SECTION') for (const flow of top.children) if (flow.type === 'SECTION') for (const f of flow.children) if (f.type === 'FRAME') now.push(f.id + '\t' + f.name + '\t' + top.name + '\t' + flow.name);
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const old = now.filter(r => !NEW.includes(r.split('\t')[0]));
return { page: page.name, now: now.length, old: old.length, hashOld: fnv(old.sort().join('\n')), added: now.filter(r => NEW.includes(r.split('\t')[0])) };
