// Conferência da correção da trilha (achado de reviews/flows.md), só leitura.
// Roda por use_figma uma vez por página: PAGE_ID = '22:4' (Componentes: as seis variantes do GettingStartedSteps),
// '22:5' (Telas no computador) e '22:6' (Telas no celular): os quadros `getting-started / *`.
// A base dos quadros é a leitura do verificador de fluxos (flows-review/output.md e compare.out), antes da correção.
const PAGE_ID = '22:4';
const SET_ID = '523:2577';
const BASE = { // caixa da trilha [x, y, w, h] relativa ao quadro, x dos marcadores, y do primeiro irmão abaixo da trilha
  '463:21762': { box: [460, 336, 520, 52], mx: [513, 643, 773, 903], first: 408 },
  '463:21835': { box: [460, 234, 520, 52], mx: [513, 643, 773, 903], first: 306 },
  '463:21938': { box: [460, 194, 520, 52], mx: [513, 643, 773, 903], first: 266 },
  '463:22048': { box: [460, 304, 520, 52], mx: [513, 643, 773, 903], first: 376 },
  '464:2891': { box: [24, 88, 342, 52], mx: [54.8, 140.3, 225.8, 311.3], first: 160 },
};
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const R = (v) => Math.round(v * 10) / 10;
const bb = (n) => n.absoluteBoundingBox;
const inside = (a, o) => a.x >= o.x - 0.5 && a.y >= o.y - 0.5 && a.x + a.width <= o.x + o.width + 0.5 && a.y + a.height <= o.y + o.height + 0.5;
const inter = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
const isVisible = (n, root) => { for (let p = n; p && p !== root.parent; p = p.parent) if (p.visible === false) return false; return true; };
const oneLine = (t) => {
  const lh = t.lineHeight;
  const px = lh && lh.unit === 'PIXELS' ? lh.value : lh && lh.unit === 'PERCENT' ? (t.fontSize * lh.value) / 100 : t.fontSize * 1.5;
  return t.height <= px + 0.5;
};
const texts = (root) => root.findAllWithCriteria({ types: ['TEXT'] }).filter((x) => isVisible(x, root));

if (PAGE_ID === '22:4') {
  const set = await figma.getNodeByIdAsync(SET_ID);
  const variants = set.children.map((v) => {
    const vb = bb(v);
    const ts = texts(v).map((t) => {
      const b = bb(t);
      return { text: t.characters, box: [R(b.x - vb.x), R(b.y - vb.y), R(b.width), R(b.height)], inside: inside(b, vb), oneLine: oneLine(t), autoResize: t.textAutoResize };
    });
    return { id: v.id, name: v.name, size: [R(v.width), R(v.height)], texts: ts, ok: ts.every((t) => t.inside && t.oneLine) };
  });
  return { set: SET_ID, variants, allOk: variants.every((v) => v.ok) };
}

const frames = page.findAll((n) => n.type === 'FRAME' && n.name.startsWith('getting-started / ') && n.parent.type === 'SECTION');
const out = [];
for (const f of frames) {
  const fb = bb(f);
  const ts = [];
  for (const i of f.findAllWithCriteria({ types: ['INSTANCE'] })) {
    const mc = await i.getMainComponentAsync();
    if (mc && mc.parent && mc.parent.id === SET_ID) ts.push([i, mc]);
  }
  const res = { id: f.id, frame: f.name, trails: ts.length };
  if (ts.length === 1) {
    const [t, mc] = ts[0];
    const tb = bb(t);
    res.variant = mc.name;
    res.detached = false;
    res.box = [R(tb.x - fb.x), R(tb.y - fb.y), R(tb.width), R(tb.height)];
    res.mx = t.children.filter((s) => s.type === 'INSTANCE').map((s) => R(bb(s.findOne((n) => n.name === 'marker')).x - fb.x));
    const sibs = t.parent.children.filter((c) => c.id !== t.id && c.visible !== false);
    res.firstBelow = R(Math.min(...sibs.map((c) => bb(c).y)) - fb.y);
    res.overlap = sibs.filter((c) => inter(bb(c), tb)).map((c) => c.name);
    res.trailTexts = texts(t).map((x) => ({ text: x.characters, inside: inside(bb(x), tb), oneLine: oneLine(x) }));
    const base = BASE[f.id];
    res.sameAsBase = !!base && JSON.stringify(res.box) === JSON.stringify(base.box) && JSON.stringify(res.mx) === JSON.stringify(base.mx) && res.firstBelow === base.first;
  }
  res.textOut = texts(f).filter((x) => !inside(bb(x), fb)).map((x) => x.characters);
  res.ok = res.trails === 1 && res.sameAsBase && res.overlap.length === 0 && res.trailTexts.every((x) => x.inside && x.oneLine) && res.textOut.length === 0;
  out.push(res);
}
return { page: page.name, frames: out, allOk: out.every((r) => r.ok) };
