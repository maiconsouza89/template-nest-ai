// Só leitura. Checksum djb2 da lista ordenada "id\tnome" dos quadros nas Sections de uma página de telas,
// para comparar com compare.py (rodada 02). Rodado uma vez por página (PAGE_ID '22:5' e '22:6').
const PAGE_ID = '22:5';
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const lines = [];
for (const s of page.children) if (s.type === 'SECTION') for (const f of s.children) if (f.type === 'FRAME') lines.push(f.id + '\t' + f.name);
lines.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const str = lines.join('\n');
let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
const conv = await figma.getNodeByIdAsync('154:7');
return { page: page.name, count: lines.length, len: str.length, djb2: h, conventions: conv ? conv.name : null };
