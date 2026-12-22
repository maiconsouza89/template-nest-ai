// Read-only. Run once per screens page (PAGE_ID = '22:5' computador, '22:6' celular).
// 1) Structure: top level = "Conventions" + feature SECTIONs; every frame sits in a flow SECTION
//    inside a feature SECTION; frame count, duplicate names, overlaps inside each flow.
// 2) getting-started / * frames: the trail is an instance of GettingStartedSteps (523:2577),
//    horizontal, inside the frame, above every other child of its parent (the form), with the
//    four markers on the same y and increasing x, and no foreign TEXT/INSTANCE overlapping it.
const PAGE_ID = '__PAGE__';
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const R = n => n.absoluteBoundingBox;
const inter = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
const within = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;
const out = { page: page.name, top: [], frames: 0, rows: [], flows: {}, dupNames: [], problems: [], gs: [] };
const names = new Map();
for (const top of page.children) {
  out.top.push(top.type + ':' + top.name);
  if (top.type !== 'SECTION') { if (top.name !== 'Conventions') out.problems.push('loose top-level ' + top.type + ' ' + top.id); continue; }
  for (const flow of top.children) {
    if (flow.type !== 'SECTION') { out.problems.push('non-flow child in feature ' + top.name + ': ' + flow.type + ' ' + flow.id); continue; }
    if (!within(R(flow), R(top))) out.problems.push('flow outside feature ' + flow.id);
    const frames = flow.children;
    if (!frames.length) out.problems.push('empty flow ' + top.name + ' > ' + flow.name);
    for (const f of frames) {
      if (f.type !== 'FRAME') { out.problems.push('non-frame in flow ' + flow.name + ': ' + f.type + ' ' + f.id); continue; }
      out.frames++;
      out.rows.push(f.id + '\t' + f.name); out.flows[top.name + ' > ' + flow.name] = (out.flows[top.name + ' > ' + flow.name] || 0) + 1;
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

const gsFrames = page.findAll(n => n.type === 'FRAME' && n.name.startsWith('getting-started /') && n.parent && n.parent.type === 'SECTION');
for (const f of gsFrames) {
  const fb = R(f);
  const trails = f.findAll(n => n.type === 'INSTANCE' && n.mainComponent && n.mainComponent.parent && n.mainComponent.parent.id === '523:2577');
  const g = { id: f.id, name: f.name, trails: trails.length, issues: [] };
  if (trails.length !== 1) { g.issues.push('trail instances=' + trails.length); out.gs.push(g); continue; }
  const t = trails[0]; const tb = R(t);
  g.variant = t.mainComponent.name; g.layoutMode = t.layoutMode;
  g.trail = { x: +(tb.x - fb.x).toFixed(1), y: +(tb.y - fb.y).toFixed(1), w: tb.width, h: tb.height };
  g.trailParent = t.parent.name + ' (' + t.parent.type + ')';
  if (t.layoutMode !== 'HORIZONTAL') g.issues.push('trail not horizontal');
  if (!within(tb, fb)) g.issues.push('trail outside frame');
  // markers
  const steps = t.children.filter(c => c.visible);
  g.markers = steps.map(s => { const m = s.findOne(c => c.visible && Math.abs(c.width - 24) < 0.5 && Math.abs(c.height - 24) < 0.5) || s; const b = R(m); return { x: +(b.x - fb.x).toFixed(1), y: +(b.y - fb.y).toFixed(1), w: b.width, h: b.height }; });
  if (steps.length !== 4) g.issues.push('steps=' + steps.length);
  for (let i = 1; i < g.markers.length; i++) {
    if (Math.abs(g.markers[i].y - g.markers[0].y) > 0.5) g.issues.push('marker y differs at ' + i);
    if (!(g.markers[i].x > g.markers[i - 1].x)) g.issues.push('marker x not increasing at ' + i);
  }
  // texts in the trail: visible, one line, inside trail and frame
  g.trailTexts = [];
  for (const tx of t.findAllWithCriteria({ types: ['TEXT'] })) {
    let vis = true; for (let p = tx; p && p.id !== t.id; p = p.parent) if (p.visible === false) vis = false;
    if (!vis) continue;
    const b = R(tx); const lh = tx.lineHeight && tx.lineHeight.unit === 'PIXELS' ? tx.lineHeight.value : 20;
    const lines = Math.round(tx.height / lh);
    g.trailTexts.push(tx.characters + ' [' + lines + ' line, x ' + (b.x - fb.x).toFixed(1) + '..' + (b.x + b.width - fb.x).toFixed(1) + ', y ' + (b.y - fb.y).toFixed(1) + ']');
    if (lines !== 1) g.issues.push('trail text multi-line: ' + tx.characters);
    if (!within(b, tb)) g.issues.push('trail text outside trail: ' + tx.characters);
  }
  // above the form: every other visible child of the trail's parent starts below the trail
  const sibs = t.parent.children.filter(c => c.id !== t.id && c.visible);
  g.formTop = sibs.length ? +(Math.min(...sibs.map(c => R(c).y)) - fb.y).toFixed(1) : null;
  g.gapToForm = g.formTop === null ? null : +(g.formTop - (g.trail.y + g.trail.h)).toFixed(1);
  g.firstSibling = sibs.length ? sibs.slice().sort((a, b) => R(a).y - R(b).y)[0].name : null;
  if (g.gapToForm === null || g.gapToForm < 0) g.issues.push('form not below trail');
  // nothing foreign overlaps the trail
  const anc = new Set(); for (let p = t.parent; p; p = p.parent) anc.add(p.id);
  const foreign = f.findAll(n => (n.type === 'TEXT' || n.type === 'INSTANCE') && n.visible && !anc.has(n.id) && n.id !== t.id && !n.id.includes(t.id.replace(/^I/, '') + ';') && !(function d(x) { for (let p = x.parent; p; p = p.parent) if (p.id === t.id) return true; return false; })(n));
  g.overlapping = foreign.filter(n => inter(R(n), tb)).map(n => n.type + ':' + n.name + ':' + n.id);
  if (g.overlapping.length) g.issues.push('overlap with trail');
  // every visible TEXT of the frame inside the frame
  const outText = f.findAllWithCriteria({ types: ['TEXT'] }).filter(n => { let v = true; for (let p = n; p && p.id !== f.id; p = p.parent) if (p.visible === false) v = false; return v && !within(R(n), fb); });
  if (outText.length) g.issues.push('text outside frame: ' + outText.map(n => n.id).join(','));
  // controls under 44px in the form (Input, Textarea, Select, Button instances)
  const small = f.findAll(n => n.type === 'INSTANCE' && n.visible && /^(Input|Textarea|Select|Button)/.test(n.mainComponent ? (n.mainComponent.parent && n.mainComponent.parent.type === 'COMPONENT_SET' ? n.mainComponent.parent.name : n.mainComponent.name) : '') && n.height < 44 && n.height > 20);
  g.smallControls = small.map(n => n.name + ':' + n.height);
  out.gs.push(g);
}
const fnv = str => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
out.idNameHash = fnv(out.rows.slice().sort().join('\n')); delete out.rows;
const detached = page.findAll(n => n.type === 'INSTANCE' && !n.mainComponent).length;
out.instancesWithoutMain = detached;
return out;
