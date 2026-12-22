// Read-only. Run once per screens page, with __PAGE__ = '22:5' (computador) or '22:6' (celular).
// For every frame of the account area (account-profile|security|danger) and of the organization
// area (organization-general|members|invitations|danger), placed in a flow section:
//  - the header instance (AccountHeader / OrganizationHeader), its variant, the name text and its
//    color variable, the 64px Avatar, its image (imageHash) or fallback, the camera button (inside
//    the avatar grown by 8px, flush to its bottom-right corner), the 44px touch target on 390,
//    the line under the name and its color variable, header texts cut or outside the frame;
//  - the account menu of the sidebar (UserMenu): avatar image or fallback, label and its variable;
//  - no "Foto"/"Logo" card title, no visible button text outside a menu, no upload/trash icons;
//  - the open DropdownMenu(Content) of the menu frames;
//  - texts outside the frame, raw solid paints outside instances, instances without main component.
// Also lists every visible "Sem nome" text of the page with its frame, its owner and its variable.
const page = await figma.getNodeByIdAsync('__PAGE__');
await figma.setCurrentPageAsync(page);
const R = n => n.absoluteBoundingBox;
const within = (a, b, m = 0.5) => a.x >= b.x - m && a.y >= b.y - m && a.x + a.width <= b.x + b.width + m && a.y + a.height <= b.y + b.height + m;
const visible = (n, stop) => { for (let p = n; p && (!stop || p.id !== stop.id); p = p.parent) { if (p.type === 'PAGE') break; if (p.visible === false) return false; } return true; };
const setName = i => i.mainComponent ? (i.mainComponent.parent && i.mainComponent.parent.type === 'COMPONENT_SET' ? i.mainComponent.parent.name : i.mainComponent.name) : '(none)';
const isDesc = (n, a) => { for (let p = n.parent; p; p = p.parent) if (p.id === a.id) return true; return false; };
const inMenu = n => { for (let p = n.parent; p; p = p.parent) if (p.type === 'INSTANCE' && /^DropdownMenu/.test(setName(p))) return true; return false; };
const varCache = {};
const colorVar = async n => {
  const f = Array.isArray(n.fills) ? n.fills.find(p => p.visible !== false) : null;
  if (!f) return 'none';
  if (!(f.boundVariables && f.boundVariables.color)) return 'RAW';
  const id = f.boundVariables.color.id;
  if (!(id in varCache)) { const v = await figma.variables.getVariableByIdAsync(id); varCache[id] = v ? v.name : '?'; }
  return varCache[id];
};
const avatarInfo = (av, stop) => {
  if (!av) return null;
  const img = av.findOne(n => visible(n, stop) && Array.isArray(n.fills) && n.fills.some(p => p.type === 'IMAGE' && p.visible !== false));
  const fb = av.findOne(n => n.type === 'TEXT' && visible(n, stop));
  const b = R(av);
  return { variant: av.mainComponent ? av.mainComponent.name : '(none)', size: Math.round(b.width) + 'x' + Math.round(b.height), image: img ? img.fills.find(p => p.type === 'IMAGE').imageHash.slice(0, 10) : null, fallback: fb ? fb.characters : null };
};
const isArea = name => /^(account-(profile|security|danger)|organization-(general|members|invitations|danger)) \//.test(name);
const canChange = name => /^(account-profile|organization-general) \//.test(name);
const BTN = ['Enviar foto', 'Trocar foto', 'Enviar logo', 'Trocar logo', 'Alterar foto', 'Alterar logo'];
const out = { page: page.name, frames: [], semNome: [] };
const frames = page.findAll(n => n.type === 'FRAME' && n.parent && n.parent.type === 'SECTION' && isArea(n.name));
for (const f of frames) {
  const fb = R(f);
  const r = { id: f.id, name: f.name, w: Math.round(fb.width), issues: [] };
  const heads = f.findAll(n => n.type === 'INSTANCE' && /^(AccountHeader|OrganizationHeader)$/.test(setName(n)) && visible(n, f));
  if (heads.length !== 1) r.issues.push('header instances=' + heads.length);
  const h = heads[0];
  if (h) {
    const hb = R(h);
    r.header = setName(h) + ' [' + h.mainComponent.name + ']';
    const av = h.findOne(n => n.type === 'INSTANCE' && setName(n) === 'Avatar' && visible(n, f));
    r.avatar = avatarInfo(av, f);
    if (!av) r.issues.push('no Avatar in header');
    else if (r.avatar.size !== '64x64') r.issues.push('avatar ' + r.avatar.size);
    const nameT = h.findOne(n => n.type === 'TEXT' && n.name === 'name' && visible(n, f));
    if (nameT) r.nameText = { chars: nameT.characters, var: await colorVar(nameT), size: nameT.fontSize };
    const line = h.findOne(n => n.type === 'TEXT' && /line/.test(n.name) && visible(n, f));
    if (line) r.line = { chars: line.characters, var: await colorVar(line) };
    const btn = h.findOne(n => n.type === 'INSTANCE' && setName(n) === 'Button' && visible(n, f));
    r.hasButton = !!btn;
    if (btn && av) {
      const ab = R(av), bb = R(btn);
      const grown = { x: ab.x - 8, y: ab.y - 8, width: ab.width + 16, height: ab.height + 16 };
      const tt = h.findOne(n => n.name === 'touch-target' && visible(n, f));
      r.button = { name: btn.name, variant: btn.mainComponent.name, size: Math.round(bb.width) + 'x' + Math.round(bb.height), dRight: Math.round(ab.x + ab.width - (bb.x + bb.width)), dBottom: Math.round(ab.y + ab.height - (bb.y + bb.height)), touch: tt ? Math.round(tt.width) + 'x' + Math.round(tt.height) : null };
      if (!within(bb, grown)) r.issues.push('button outside avatar+8');
      if (r.w === 390 && !(tt && tt.width >= 44 && tt.height >= 44)) r.issues.push('390 without 44 touch');
      if (!canChange(f.name)) r.issues.push('button on other tab');
      const expected = (r.avatar.image ? 'Alterar ' : 'Enviar ') + (setName(h) === 'AccountHeader' ? 'foto' : 'logo');
      if (btn.name !== expected) r.issues.push('button name ' + btn.name + ' != ' + expected);
    }
    for (const t of h.findAll(n => n.type === 'TEXT' && visible(n, f))) {
      if (!within(R(t), fb)) r.issues.push('header text outside frame: ' + t.characters);
      if (t.textTruncation === 'ENDING') r.issues.push('header text truncation on: ' + t.characters);
      const rb = t.absoluteRenderBounds;
      if (rb && !within(rb, hb, 3)) r.issues.push('header text render outside header: ' + t.characters);
    }
    r.headerXY = Math.round(hb.x - fb.x) + ',' + Math.round(hb.y - fb.y) + ' ' + Math.round(hb.width) + 'x' + Math.round(hb.height);
  }
  // sidebar / top bar account menu
  const um = f.findOne(n => n.type === 'INSTANCE' && setName(n) === 'UserMenu' && visible(n, f));
  if (um) {
    const av = um.findOne(n => n.type === 'INSTANCE' && setName(n) === 'Avatar' && visible(n, f));
    const label = um.findOne(n => n.type === 'TEXT' && n.name === 'label' && visible(n, f));
    r.userMenu = { avatar: avatarInfo(av, f), label: label ? label.characters : null, labelVar: label ? await colorVar(label) : null };
  } else {
    // mobile: any avatar outside the header (top bar)
    const avs = f.findAll(n => n.type === 'INSTANCE' && setName(n) === 'Avatar' && visible(n, f) && !(h && isDesc(n, h)) && !inMenu(n));
    r.otherAvatars = avs.slice(0, 6).map(a => { const i = avatarInfo(a, f); let o = ''; for (let p = a.parent; p && p.id !== f.id; p = p.parent) if (p.type === 'INSTANCE') { o = setName(p); break; } return o + ':' + i.variant + ':' + (i.image || i.fallback); });
  }
  const titles = f.findAll(n => n.type === 'TEXT' && visible(n, f) && /^(Foto|Logo)$/.test(n.characters.trim()));
  if (titles.length) r.issues.push('Foto/Logo text: ' + titles.map(n => n.id).join(','));
  const bt = f.findAll(n => n.type === 'TEXT' && visible(n, f) && (BTN.includes(n.characters.trim()) || (canChange(f.name) && n.characters.trim() === 'Remover')) && !inMenu(n));
  if (bt.length) r.issues.push('button text outside menu: ' + bt.map(n => n.characters + '@' + n.id).join(','));
  if (canChange(f.name)) {
    const ic = f.findAll(n => n.type === 'INSTANCE' && /^Icon\/(upload|trash-2)$/.test(setName(n)) && visible(n, f) && !inMenu(n));
    if (ic.length) r.issues.push('upload/trash icon: ' + ic.map(n => n.id).join(','));
  }
  const menus = f.findAll(n => n.type === 'INSTANCE' && /^DropdownMenu(Content)?$/.test(setName(n)) && visible(n, f) && !(n.parent && inMenu(n)));
  if (menus.length) r.menus = menus.map(m => { const mb = R(m); return { id: m.id, set: setName(m), xy: Math.round(mb.x - fb.x) + ',' + Math.round(mb.y - fb.y), items: m.findAll(n => n.type === 'TEXT' && visible(n, f)).map(t => t.characters), inside: within(mb, fb) }; });
  const outT = f.findAllWithCriteria({ types: ['TEXT'] }).filter(n => visible(n, f) && !within(R(n), fb));
  if (outT.length) r.issues.push('text outside frame: ' + outT.map(n => n.id).join(','));
  const raw = f.findAll(n => { for (let p = n.parent; p && p.id !== f.id; p = p.parent) if (p.type === 'INSTANCE') return false; return visible(n, f) && ['fills', 'strokes'].some(k => Array.isArray(n[k]) && n[k].some(p => p.type === 'SOLID' && p.visible !== false && !(p.boundVariables && p.boundVariables.color))); });
  if (raw.length) r.issues.push('raw paints: ' + raw.map(n => n.id).join(','));
  const noMain = f.findAll(n => n.type === 'INSTANCE' && !n.mainComponent).length;
  if (noMain) r.issues.push('instances without main: ' + noMain);
  out.frames.push(r);
}
for (const t of page.findAllWithCriteria({ types: ['TEXT'] })) {
  if (t.characters.trim() !== 'Sem nome' || !visible(t)) continue;
  let fr = t; while (fr.parent && fr.parent.type !== 'SECTION' && fr.parent.type !== 'PAGE') fr = fr.parent;
  let owner = ''; for (let p = t.parent; p && p.id !== fr.id; p = p.parent) if (p.type === 'INSTANCE') { owner = setName(p); break; }
  out.semNome.push({ frame: fr.name, frameId: fr.id, owner, textName: t.name, var: await colorVar(t), size: t.fontSize });
}
out.count = out.frames.length;
out.withIssues = out.frames.filter(r => r.issues.length).map(r => r.id + ' ' + r.name + ': ' + r.issues.join(' | '));
return out;
