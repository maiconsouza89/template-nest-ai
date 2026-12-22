// Read-only. Run once per screens page: __PAGE__ = '22:5' (computador) or '22:6' (celular).
// What steps 11-13 checked, still valid after step 14:
// top level = "Conventions" + feature SECTIONs; every frame in a flow SECTION inside a feature;
// no empty flow; no overlap between frames of a flow nor between feature sections; no duplicate
// frame name; no instance without main component; no visible text outside its frame;
// in 390 frames, no interactive control under 44px unless it sits in a 44px touch target.
// Returns the rows "id\tname\tfeature\tflow" to diff against flows/frames.tsv.
const PAGE_ID = '__PAGE__';
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const R = n => n.absoluteBoundingBox;
const inter = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
const within = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;
const visible = (n, stop) => { for (let p = n; p && p.id !== stop.id; p = p.parent) if (p.visible === false) return false; return true; };
const setName = i => i.mainComponent ? (i.mainComponent.parent && i.mainComponent.parent.type === 'COMPONENT_SET' ? i.mainComponent.parent.name : i.mainComponent.name) : '(none)';
const out = { page: page.name, top: [], frames: 0, rows: [], problems: [], dupNames: [], textOutside: [], small390: [] };
const names = new Map();
const allFrames = [];
for (const top of page.children) {
  out.top.push(top.type + ':' + top.name);
  if (top.type !== 'SECTION') { if (top.name !== 'Conventions') out.problems.push('loose top-level ' + top.type + ' ' + top.id); continue; }
  for (const flow of top.children) {
    if (flow.type !== 'SECTION') { out.problems.push('non-flow child in ' + top.name + ': ' + flow.type + ' ' + flow.id); continue; }
    if (!within(R(flow), R(top))) out.problems.push('flow outside feature ' + flow.id);
    const frames = flow.children;
    if (!frames.length) out.problems.push('empty flow ' + top.name + ' > ' + flow.name);
    for (const f of frames) {
      if (f.type !== 'FRAME') { out.problems.push('non-frame in flow ' + flow.name + ': ' + f.type + ' ' + f.id); continue; }
      out.frames++; allFrames.push(f);
      out.rows.push(f.id + '\t' + f.name + '\t' + top.name + '\t' + flow.name);
      names.set(f.name, (names.get(f.name) || 0) + 1);
      if (!within(R(f), R(flow))) out.problems.push('frame outside flow ' + f.id);
    }
    for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++)
      if (inter(R(frames[i]), R(frames[j]))) out.problems.push('overlap ' + frames[i].id + ' ' + frames[j].id);
  }
}
const tops = page.children.filter(n => n.type === 'SECTION');
for (let i = 0; i < tops.length; i++) for (let j = i + 1; j < tops.length; j++) if (inter(R(tops[i]), R(tops[j]))) out.problems.push('feature overlap ' + tops[i].id + ' ' + tops[j].id);
for (const [k, c] of names) if (c > 1) out.dupNames.push(k);
for (const f of allFrames) {
  const fb = R(f);
  const t = f.findAllWithCriteria({ types: ['TEXT'] }).filter(n => visible(n, f) && !within(R(n), fb));
  if (t.length) out.textOutside.push(f.id + ' ' + f.name + ': ' + t.length);
  if (/\/ 390$/.test(f.name) && !/^(login|register|forgot|reset|verify|accept|getting-started)/.test(f.name)) {
    const small = f.findAll(n => n.type === 'INSTANCE' && visible(n, f) && /^(Button|Input|Textarea|SelectTrigger|TabsTrigger|StatusChip|SidebarMenuButton|DropdownMenuItem|InputGroup|DatePickerTrigger|TimeInput|CalendarDay)$/.test(setName(n)) && n.height < 44 && n.height > 20)
      .filter(n => { for (let p = n.parent; p; p = p.parent) if (p.type !== 'INSTANCE' && p.name === 'touch-target' && p.height >= 44) return false; for (let p = n.parent; p && p.id !== f.id; p = p.parent) if (p.type === 'INSTANCE' && /^(Button|InputGroup|DatePicker|Calendar|PasswordInput|SelectTrigger|Select)$/.test(setName(p))) return false; return true; });
    if (small.length) out.small390.push(f.id + ' ' + f.name + ': ' + small.map(n => setName(n) + ':' + n.name + ':' + Math.round(n.height)).join(', '));
  }
}
out.instancesWithoutMain = page.findAll(n => n.type === 'INSTANCE' && !n.mainComponent).length;
return out;
