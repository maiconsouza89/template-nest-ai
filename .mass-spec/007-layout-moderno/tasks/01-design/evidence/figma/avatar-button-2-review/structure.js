// Read-only. Run once per screens page, with __PAGE__ = '22:5' or '22:6'.
// What steps 11 to 13 checked, plus step 14's "three new frames in their flow sections":
//  - top level: feature sections (and "Conventions" frame on the computer page);
//  - every frame sits in a flow section inside a feature section; no empty flow;
//  - no frame overlaps another of the same flow; no feature section overlaps another; no flow overlaps another in its feature;
//  - no repeated frame name; the rows id \t name \t feature \t flow, to diff against flows/frames.tsv;
//  - visible texts outside their frame; instances without main component;
//  - 390 frames: Button/Input/TabsTrigger/... instances under 44px not inside a >=44 touch-target;
//  - dialog-* frames of the two areas: the header instance and its avatar image.
const page = await figma.getNodeByIdAsync('__PAGE__');
await figma.setCurrentPageAsync(page);
const R = n => n.absoluteBoundingBox;
const within = (a, b, m = 0.5) => a.x >= b.x - m && a.y >= b.y - m && a.x + a.width <= b.x + b.width + m && a.y + a.height <= b.y + b.height + m;
const inter = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
const visible = (n, stop) => { for (let p = n; p && p.id !== stop.id; p = p.parent) if (p.visible === false) return false; return true; };
const setName = i => i.mainComponent ? (i.mainComponent.parent && i.mainComponent.parent.type === 'COMPONENT_SET' ? i.mainComponent.parent.name : i.mainComponent.name) : '(none)';
const out = { page: page.name, top: page.children.map(n => n.type + ':' + n.name), rows: [], problems: [], dupNames: [], textOutside: [], small390: [], noMain: 0, dialogs: [] };
const names = {};
const features = page.children.filter(n => n.type === 'SECTION');
for (let i = 0; i < features.length; i++) for (let j = i + 1; j < features.length; j++) if (inter(R(features[i]), R(features[j]))) out.problems.push('features overlap ' + features[i].name + ' / ' + features[j].name);
for (const feat of features) {
  const flows = feat.children.filter(n => n.type === 'SECTION');
  const strays = feat.children.filter(n => n.type === 'FRAME');
  if (strays.length) out.problems.push('frames directly in feature ' + feat.name + ': ' + strays.map(s => s.name).join(','));
  for (let i = 0; i < flows.length; i++) for (let j = i + 1; j < flows.length; j++) if (inter(R(flows[i]), R(flows[j]))) out.problems.push('flows overlap ' + flows[i].name + ' / ' + flows[j].name);
  for (const flow of flows) {
    const frames = flow.children.filter(n => n.type === 'FRAME');
    if (!frames.length) out.problems.push('empty flow ' + feat.name + ' > ' + flow.name);
    for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++) if (inter(R(frames[i]), R(frames[j]))) out.problems.push('frames overlap ' + frames[i].name + ' / ' + frames[j].name);
    for (const f of frames) {
      if (!within(R(f), R(flow))) out.problems.push('frame outside its flow ' + f.name);
      out.rows.push(f.id + '\t' + f.name + '\t' + feat.name + '\t' + flow.name);
      names[f.name] = (names[f.name] || 0) + 1;
      const fb = R(f);
      const outT = f.findAllWithCriteria({ types: ['TEXT'] }).filter(t => visible(t, f) && !within(R(t), fb));
      if (outT.length) out.textOutside.push(f.name + ' ' + f.id + ': ' + outT.length);
      out.noMain += f.findAll(n => n.type === 'INSTANCE' && !n.mainComponent).length;
      if (Math.round(fb.width) === 390) {
        const small = f.findAll(n => n.type === 'INSTANCE' && visible(n, f) && /^(Button|Input|Textarea|SelectTrigger|TabsTrigger|SidebarMenuButton|DropdownMenuItem|Checkbox|Switch)$/.test(setName(n)) && n.height < 44 && n.height > 20 && !(() => { for (let p = n.parent; p && p.id !== f.id; p = p.parent) if (p.name === 'touch-target' && p.height >= 44) return true; return false; })());
        if (small.length) out.small390.push(f.name + ' ' + f.id + ': ' + small.map(n => setName(n) + ':' + n.name + ':' + Math.round(n.height)).join(', '));
      }
      if (/^dialog-/.test(f.name)) {
        const h = f.findOne(n => n.type === 'INSTANCE' && /^(AccountHeader|OrganizationHeader)$/.test(setName(n)) && visible(n, f));
        if (h) {
          const img = h.findOne(n => visible(n, f) && Array.isArray(n.fills) && n.fills.some(p => p.type === 'IMAGE' && p.visible !== false));
          const btn = h.findOne(n => n.type === 'INSTANCE' && setName(n) === 'Button' && visible(n, f));
          out.dialogs.push(f.name + ' ' + f.id + ': ' + setName(h) + ' [' + h.mainComponent.name + '] image=' + (img ? img.fills.find(p => p.type === 'IMAGE').imageHash.slice(0, 10) : 'none') + ' button=' + (btn ? btn.name : 'none'));
        }
      }
    }
  }
}
out.dupNames = Object.entries(names).filter(([, c]) => c > 1).map(([n]) => n);
out.count = out.rows.length;
return out;
