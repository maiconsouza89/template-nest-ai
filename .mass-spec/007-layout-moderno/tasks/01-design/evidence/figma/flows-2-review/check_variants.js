// Read-only. Page Componentes (22:4): every visible TEXT inside each variant of
// GettingStartedSteps (523:2577) must lie inside the variant box and be one line.
const page = await figma.getNodeByIdAsync('22:4');
await figma.setCurrentPageAsync(page);
const set = await figma.getNodeByIdAsync('523:2577');
const isVisible = (n, root) => { for (let p = n; p && p !== root.parent; p = p.parent) if (p.visible === false) return false; return true; };
const out = { set: { id: set.id, name: set.name, type: set.type, w: set.width, h: set.height }, variants: [], problems: [] };
for (const v of set.children) {
  const vb = v.absoluteBoundingBox;
  const row = { id: v.id, name: v.name, w: v.width, h: v.height, layoutMode: v.layoutMode, clips: v.clipsContent,
    primarySizing: v.primaryAxisSizingMode, counterSizing: v.counterAxisSizingMode, texts: [] };
  const steps = v.children.filter(c => c.type === 'INSTANCE').map(c => ({ id: c.id, name: c.name, main: c.mainComponent && c.mainComponent.name, x: c.x, y: c.y, w: c.width, h: c.height }));
  row.steps = steps;
  for (const t of v.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!isVisible(t, v)) continue;
    const b = t.absoluteBoundingBox; const r = t.absoluteRenderBounds;
    const fs = typeof t.fontSize === 'number' ? t.fontSize : null;
    const lh = t.lineHeight && t.lineHeight.unit === 'PIXELS' ? t.lineHeight.value : (t.lineHeight && t.lineHeight.unit === 'PERCENT' && fs ? fs * t.lineHeight.value / 100 : (fs ? fs * 1.2 : null));
    const lines = lh ? Math.round(t.height / lh) : null;
    const rel = { x: +(b.x - vb.x).toFixed(1), y: +(b.y - vb.y).toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) };
    const rrel = r ? { x: +(r.x - vb.x).toFixed(1), y: +(r.y - vb.y).toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) } : null;
    const inside = (bx) => bx && bx.x >= -0.5 && bx.y >= -0.5 && bx.x + bx.w <= vb.width + 0.5 && bx.y + bx.h <= vb.height + 0.5;
    const item = { id: t.id, chars: t.characters, autoResize: t.textAutoResize, fontSize: fs, lineHeightPx: lh, lines, box: rel, render: rrel, inside: inside(rel) && (rrel ? inside(rrel) : true) };
    row.texts.push(item);
    if (!item.inside) out.problems.push({ variant: v.name, id: t.id, chars: t.characters, issue: 'outside', box: rel, render: rrel });
    if (lines !== 1) out.problems.push({ variant: v.name, id: t.id, chars: t.characters, issue: 'lines=' + lines, box: rel });
  }
  out.variants.push(row);
}
return out;
