// Read-only, on Componentes (22:4). For every variant of AccountHeader (557:2725) and OrganizationHeader (557:2917):
//  - the Avatar instance (xl, 64x64; circle on the account, square on the organization), image per the variant;
//  - button=none: no Button; sm: Button outline icon-xs 28px; touch: Button icon-sm 32px in a 44x44 touch-target;
//    the button flush to the avatar's bottom-right corner, with Icon/camera; state=removing: Button loading + loader icon;
//  - line: none / notice (muted-foreground) / error (destructive);
//  - name (AccountHeader): set -> "name" text in foreground; empty -> "Sem nome" in muted-foreground;
//  - no raw value on non-instance nodes: padding, gap, radius bound to variables when non-zero, solid paints bound,
//    texts with a text style or bound font variables;
//  - texts: no truncation, rendered inside the variant; instances with main component.
const page = await figma.getNodeByIdAsync('22:4');
await figma.setCurrentPageAsync(page);
const R = n => n.absoluteBoundingBox;
const within = (a, b, m = 0.5) => a.x >= b.x - m && a.y >= b.y - m && a.x + a.width <= b.x + b.width + m && a.y + a.height <= b.y + b.height + m;
const setName = i => i.mainComponent ? (i.mainComponent.parent && i.mainComponent.parent.type === 'COMPONENT_SET' ? i.mainComponent.parent.name : i.mainComponent.name) : '(none)';
const inInstance = (n, root) => { for (let p = n.parent; p && p.id !== root.id; p = p.parent) if (p.type === 'INSTANCE') return true; return false; };
const vc = {};
const vname = async id => { if (!(id in vc)) { const v = await figma.variables.getVariableByIdAsync(id); vc[id] = v ? v.name : '?'; } return vc[id]; };
const textVar = async t => { const f = t.fills.find(p => p.visible !== false); return f && f.boundVariables && f.boundVariables.color ? await vname(f.boundVariables.color.id) : 'RAW'; };
const out = { issues: [], variants: [] };
for (const id of ['557:2725', '557:2917']) {
  const set = await figma.getNodeByIdAsync(id);
  const isAcc = set.name === 'AccountHeader';
  for (const v of set.children) {
    const p = Object.fromEntries(v.name.split(', ').map(s => s.split('=')));
    const iss = [];
    const vb = R(v);
    const av = v.findOne(n => n.type === 'INSTANCE' && setName(n) === 'Avatar');
    if (!av) iss.push('no avatar');
    else {
      const ab = R(av);
      if (Math.round(ab.width) !== 64 || Math.round(ab.height) !== 64) iss.push('avatar ' + ab.width + 'x' + ab.height);
      const want = 'size=xl, image=' + p.image + ', shape=' + (isAcc ? 'circle' : 'square');
      if (av.mainComponent.name !== want) iss.push('avatar variant ' + av.mainComponent.name);
    }
    const btn = v.findOne(n => n.type === 'INSTANCE' && setName(n) === 'Button');
    if (p.button === 'none') { if (btn) iss.push('button on none'); }
    else if (!btn) iss.push('no button');
    else {
      const bb = R(btn), ab = R(av);
      const size = p.button === 'sm' ? 28 : 32;
      if (Math.round(bb.width) !== size || Math.round(bb.height) !== size) iss.push('button ' + bb.width);
      if (!/variant=outline/.test(btn.mainComponent.name) || !btn.mainComponent.name.includes(p.button === 'sm' ? 'size=icon-xs' : 'size=icon-sm')) iss.push('button variant ' + btn.mainComponent.name);
      if (Math.round(ab.x + ab.width - bb.x - bb.width) !== 0 || Math.round(ab.y + ab.height - bb.y - bb.height) !== 0) iss.push('button not flush');
      const icon = btn.findOne(n => n.type === 'INSTANCE' && /^Icon\//.test(setName(n)) && n.visible !== false);
      const wantIcon = p.state === 'removing' ? 'Icon/loader-circle' : 'Icon/camera';
      if (!icon || setName(icon) !== wantIcon) iss.push('icon ' + (icon ? setName(icon) : 'none'));
      if (p.state === 'removing' && !/state=loading/.test(btn.mainComponent.name)) iss.push('removing not loading');
      const tt = v.findOne(n => n.name === 'touch-target');
      if (p.button === 'touch' && !(tt && Math.round(tt.width) === 44 && Math.round(tt.height) === 44)) iss.push('touch target');
      if (p.button === 'sm' && tt) iss.push('touch target on sm');
      const expectName = (p.image === 'true' ? 'Alterar ' : 'Enviar ') + (isAcc ? 'foto' : 'logo');
      if (btn.name !== expectName) iss.push('button name ' + btn.name);
    }
    const line = v.findOne(n => n.type === 'TEXT' && /line/.test(n.name) && n.visible !== false);
    if (p.line === 'none' && line) iss.push('line on none');
    if (p.line !== 'none') { if (!line) iss.push('no line'); else { const want = p.line === 'error' ? 'destructive' : 'muted-foreground'; const got = await textVar(line); if (got !== want) iss.push('line var ' + got); } }
    const nameT = v.findOne(n => n.type === 'TEXT' && n.name === 'name' && n.visible !== false);
    if (!nameT) iss.push('no name text');
    else {
      const got = await textVar(nameT);
      if (isAcc && p.name === 'empty') { if (nameT.characters !== 'Sem nome' || got !== 'muted-foreground') iss.push('empty name ' + nameT.characters + ' ' + got); }
      else if (got !== 'foreground') iss.push('name var ' + got);
    }
    // raw values on own nodes (not inside instances)
    const own = [v, ...v.findAll(n => !inInstance(n, v))];
    for (const n of own) {
      if (n.type === 'INSTANCE') continue;
      const bv = n.boundVariables || {};
      if ('layoutMode' in n && n.layoutMode !== 'NONE') {
        for (const k of ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'itemSpacing']) if (n[k] && !bv[k]) iss.push('raw ' + k + '=' + n[k] + ' on ' + n.name);
      }
      if ('cornerRadius' in n && typeof n.cornerRadius === 'number' && n.cornerRadius > 0 && !(bv.topLeftRadius || bv.cornerRadius)) iss.push('raw radius ' + n.cornerRadius + ' on ' + n.name);
      for (const k of ['fills', 'strokes']) if (Array.isArray(n[k]) && n[k].some(pt => pt.type === 'SOLID' && pt.visible !== false && !(pt.boundVariables && pt.boundVariables.color))) iss.push('raw ' + k + ' on ' + n.name);
      if (n.type === 'TEXT') {
        if (!n.textStyleId && !(bv.fontSize && bv.fontFamily)) iss.push('text without style ' + n.name);
        if (n.textTruncation === 'ENDING') iss.push('truncation ' + n.name);
        if (n.visible !== false && n.absoluteRenderBounds && !within(n.absoluteRenderBounds, vb, 3)) iss.push('text rendered outside ' + n.name);
      }
    }
    if (v.findAll(n => n.type === 'INSTANCE' && !n.mainComponent).length) iss.push('instance without main');
    out.variants.push(set.name + ' {' + v.name + '} ' + Math.round(vb.width) + 'x' + Math.round(vb.height) + (iss.length ? ' ISSUES: ' + iss.join('; ') : ' ok'));
    if (iss.length) out.issues.push(set.name + ' {' + v.name + '}: ' + iss.join('; '));
  }
}
return out;
