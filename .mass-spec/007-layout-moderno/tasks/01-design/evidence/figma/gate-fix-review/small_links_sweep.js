// Só leitura, página '22:6'. Linhas, links e cartões de lista abaixo de 44px nos quadros 390 com sessão (Topbar/SidebarInset),
// para pegar o "link da lista" desenhado como frame, que a leitura por instância não vê.
const page = await figma.getNodeByIdAsync('22:6');
await figma.setCurrentPageAsync(page);
const RX = /(Item|Row|Card|Link|Anchor|Nav|Entry)\b/;
const out = {};
for (const s of page.children) if (s.type==='SECTION') for (const f of s.children) if (f.type==='FRAME' && f.width===390) {
  const session = f.findOne(n=>n.type==='FRAME' && (n.name==='Topbar'||n.name==='SidebarInset'));
  if (!session) continue;
  for (const n of f.findAll(n => (n.type==='FRAME'||n.type==='INSTANCE') && n.visible && RX.test(n.name) && n.height < 44)) {
    let hidden=false, p=n.parent; while(p && p.id!==f.id){ if('visible' in p && !p.visible){hidden=true;break;} p=p.parent; }
    if (hidden) continue;
    const k = `${n.type} "${n.name}" h=${Math.round(n.height)} parent="${n.parent.name}" ph=${Math.round(n.parent.height)}`;
    out[k] = out[k] || {count:0, frames:[], ex:n.id}; out[k].count++; if (!out[k].frames.includes(f.name)) out[k].frames.push(f.name);
  }
}
return out;
