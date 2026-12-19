// Read-only. The one-off reads of this review, each run as its own use_figma call (the page set once per call).
const setName = i => i.mainComponent ? (i.mainComponent.parent && i.mainComponent.parent.type === 'COMPONENT_SET' ? i.mainComponent.parent.name : i.mainComponent.name) : '(none)';

// 1. On 22:5 — "Sem nome", initials and email texts of 480:36618, with the instance chain and the color variable.
{
  await figma.setCurrentPageAsync(await figma.getNodeByIdAsync('22:5'));
  const f = await figma.getNodeByIdAsync('480:36618');
  const out = [];
  for (const t of f.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!/Sem nome|AN|ana@/.test(t.characters)) continue;
    const chain = []; for (let p = t.parent; p && p.id !== f.id; p = p.parent) if (p.type === 'INSTANCE') chain.push(setName(p) + '[' + p.mainComponent.name + ']');
    const fill = t.fills[0];
    const v = fill && fill.boundVariables && fill.boundVariables.color ? (await figma.variables.getVariableByIdAsync(fill.boundVariables.color.id)).name : null;
    out.push({ id: t.id, name: t.name, chars: t.characters, size: t.fontSize, weight: t.fontName.style, var: v, chain });
  }
  return out;
}

// 2. On 22:4 — axes and variants of 557:2725 / 557:2917; Avatar set; raw characters of the descriptions.
{
  await figma.setCurrentPageAsync(await figma.getNodeByIdAsync('22:4'));
  const out = {};
  for (const id of ['557:2725', '557:2917']) {
    const s = await figma.getNodeByIdAsync(id);
    const d = s.description;
    out[id] = { axes: Object.keys(s.componentPropertyDefinitions), variants: s.children.map(c => c.name + ' ' + c.id), amp: (d.match(/&/g) || []).length, quotes: (d.match(/"/g) || []).length, markdown: s.descriptionMarkdown };
  }
  return out;
}

// 3. On 22:4 — variants overlapping or outside their set; radius of the camera button and its variable.
{
  await figma.setCurrentPageAsync(await figma.getNodeByIdAsync('22:4'));
  const inter = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
  const within = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;
  const out = {};
  for (const id of ['557:2725', '557:2917']) {
    const s = await figma.getNodeByIdAsync(id); const k = s.children; const ov = [], outside = [], radii = [];
    for (let i = 0; i < k.length; i++) { if (!within(k[i].absoluteBoundingBox, s.absoluteBoundingBox)) outside.push(k[i].name); for (let j = i + 1; j < k.length; j++) if (inter(k[i].absoluteBoundingBox, k[j].absoluteBoundingBox)) ov.push(k[i].name + ' / ' + k[j].name); }
    for (const v of k) { const b = v.findOne(n => n.type === 'INSTANCE' && /^(Enviar|Alterar)/.test(n.name)); if (b) { const bv = b.boundVariables || {}; const r = bv.topLeftRadius || bv.cornerRadius; radii.push(b.cornerRadius + ':' + (r ? (await figma.variables.getVariableByIdAsync((Array.isArray(r) ? r[0] : r).id)).name : null)); } }
    out[s.name] = { overlaps: ov, outside, radii: [...new Set(radii)] };
  }
  return out;
}

// 4. On 22:5 — the "Cabeçalho das áreas" text of Conventions (154:7).
{
  await figma.setCurrentPageAsync(await figma.getNodeByIdAsync('22:5'));
  const conv = await figma.getNodeByIdAsync('154:7');
  return conv.findAllWithCriteria({ types: ['TEXT'] }).filter(t => /Cabeçalho das áreas|AccountHeader|Sem nome|name=empty/.test(t.characters)).map(t => t.id + ': ' + t.characters);
}

// 5. On 22:5 — which image stands for Ana in frames with images (owner instance, label, imageHash).
{
  await figma.setCurrentPageAsync(await figma.getNodeByIdAsync('22:5'));
  const out = {};
  for (const id of ['480:49903', '480:50859', '457:18050']) {
    const f = await figma.getNodeByIdAsync(id); const rows = [];
    for (const av of f.findAll(n => n.type === 'INSTANCE' && setName(n) === 'Avatar')) {
      const img = av.findOne(n => n.visible !== false && Array.isArray(n.fills) && n.fills.some(p => p.type === 'IMAGE'));
      if (!img) continue;
      let owner = av.parent; while (owner && owner.type !== 'INSTANCE') owner = owner.parent;
      const label = owner ? owner.findOne(n => n.type === 'TEXT' && /name|label/.test(n.name)) : null;
      rows.push((owner ? setName(owner) : '') + ':' + (label ? label.characters : '') + ':' + img.fills.find(p => p.type === 'IMAGE').imageHash.slice(0, 10));
    }
    out[f.name] = rows;
  }
  return out;
}
