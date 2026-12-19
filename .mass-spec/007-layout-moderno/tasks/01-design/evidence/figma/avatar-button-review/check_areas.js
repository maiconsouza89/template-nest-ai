// Read-only. Run once per screens page: __PAGE__ = '22:5' (computador) or '22:6' (celular).
// Checks the step 14 of plan.md on every frame of the account and organization areas:
// the header instance (AccountHeader 557:2725 / OrganizationHeader 557:2917), its variant,
// the 64px avatar, initials or image, the camera button inside the avatar box grown by 8px,
// the 44px touch target in 390 frames, the line under the name, no card "Foto"/"Logo",
// no visible button text "Enviar/Trocar foto|logo" or "Remover" outside a menu,
// the open menu (DropdownMenu) in the photo-menu / logo-menu frames, texts outside the frame,
// instances without main component, raw (unbound) solid paints outside instances.
const PAGE_ID = '__PAGE__';
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const R = n => n.absoluteBoundingBox;
const within = (a, b, m = 0.5) => a.x >= b.x - m && a.y >= b.y - m && a.x + a.width <= b.x + b.width + m && a.y + a.height <= b.y + b.height + m;
const inter = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
const visible = (n, stop) => { for (let p = n; p && p.id !== stop.id; p = p.parent) if (p.visible === false) return false; return true; };
const setName = i => i.mainComponent ? (i.mainComponent.parent && i.mainComponent.parent.type === 'COMPONENT_SET' ? i.mainComponent.parent.name : i.mainComponent.name) : '(none)';
const inMenu = n => { for (let p = n.parent; p; p = p.parent) if (p.type === 'INSTANCE' && /^DropdownMenu/.test(setName(p))) return true; return false; };
const isArea = name => /^(account-(profile|security|danger)|organization-(general|members|invitations|danger)) \//.test(name);
const canChange = name => /^(account-profile|organization-general) \//.test(name);
const BTN_TEXTS = ['Enviar foto', 'Trocar foto', 'Enviar logo', 'Trocar logo', 'Alterar foto', 'Alterar logo'];
const out = { page: page.name, frames: [], problems: [] };
const frames = page.findAll(n => n.type === 'FRAME' && n.parent && n.parent.type === 'SECTION' && isArea(n.name));
for (const f of frames) {
  const fb = R(f);
  const r = { id: f.id, name: f.name, w: Math.round(fb.width), issues: [] };
  const heads = f.findAll(n => n.type === 'INSTANCE' && /^(AccountHeader|OrganizationHeader)$/.test(setName(n)) && visible(n, f));
  r.headers = heads.length;
  if (heads.length !== 1) r.issues.push('header instances=' + heads.length);
  const h = heads[0];
  if (h) {
    const hb = R(h);
    r.variant = setName(h) + ' ' + h.mainComponent.name;
    r.header = { x: Math.round(hb.x - fb.x), y: Math.round(hb.y - fb.y), w: Math.round(hb.width), h: Math.round(hb.height) };
    const av = h.findOne(n => n.type === 'INSTANCE' && setName(n) === 'Avatar' && visible(n, f));
    if (!av) r.issues.push('no Avatar in header');
    else {
      const ab = R(av);
      r.avatar = Math.round(ab.width) + 'x' + Math.round(ab.height) + ' ' + av.mainComponent.name;
      if (Math.round(ab.width) !== 64 || Math.round(ab.height) !== 64) r.issues.push('avatar not 64');
      const fb2 = av.findOne(n => n.type === 'TEXT' && visible(n, f));
      const img = av.findOne(n => n.name === 'avatar-image' && visible(n, f));
      r.fallback = fb2 ? fb2.characters : null; r.imageShown = !!img;
      const btn = h.findOne(n => n.type === 'INSTANCE' && setName(n) === 'Button' && visible(n, f));
      if (btn) {
        const bb = R(btn);
        const grown = { x: ab.x - 8, y: ab.y - 8, width: ab.width + 16, height: ab.height + 16 };
        r.button = { name: btn.name, size: Math.round(bb.width) + 'x' + Math.round(bb.height), dxFromAvatarRight: Math.round(ab.x + ab.width - (bb.x + bb.width)), dyFromAvatarBottom: Math.round(ab.y + ab.height - (bb.y + bb.height)), state: btn.mainComponent.name };
        if (!within(bb, grown)) r.issues.push('button outside avatar+8');
        if (!within(bb, fb)) r.issues.push('button outside frame');
        const tt = h.findOne(n => n.name === 'touch-target' && visible(n, f));
        if (tt) r.button.touch = Math.round(tt.width) + 'x' + Math.round(tt.height);
        if (r.w === 390 && !(tt && tt.width >= 44 && tt.height >= 44)) r.issues.push('390 without 44 touch target');
        if (!canChange(f.name)) r.issues.push('button on other tab');
      }
      r.hasButton = !!btn;
    }
    const texts = h.findAll(n => n.type === 'TEXT' && visible(n, f) && !(av && n.id.includes(av.id.replace(/^I/, ''))));
    r.headerTexts = texts.filter(t => !(av && (function d(x) { for (let p = x.parent; p; p = p.parent) if (p.id === av.id) return true; return false; })(t))).map(t => t.name + '=' + t.characters);
    for (const t of texts) if (!within(R(t), fb)) r.issues.push('header text outside frame ' + t.characters);
    // things that overlap the header from outside it (not ancestors, not in it)
    const anc = new Set(); for (let p = h.parent; p; p = p.parent) anc.add(p.id);
    const isIn = x => { for (let p = x.parent; p; p = p.parent) if (p.id === h.id) return true; return false; };
    r.overHeader = f.findAll(n => (n.type === 'TEXT' || n.type === 'INSTANCE') && visible(n, f) && n.id !== h.id && !anc.has(n.id) && !isIn(n) && inter(R(n), hb)).filter(n => { for (let p = n.parent; p; p = p.parent) if (p.type === 'INSTANCE' && inter(R(p), hb) && !anc.has(p.id) && p.id !== n.id) return false; return true; }).map(n => n.type + ':' + n.name + ':' + n.id);
    // what follows the header: the tabs
    const tabs = f.findOne(n => n.type === 'INSTANCE' && /^Tabs/.test(setName(n)) && visible(n, f));
    if (tabs) { const tb = R(tabs); r.tabs = { x: Math.round(tb.x - fb.x), y: Math.round(tb.y - fb.y) }; if (tb.y < hb.y + hb.height) r.issues.push('tabs not below header'); }
  }
  // cards "Foto" / "Logo"
  const cardTitles = f.findAll(n => n.type === 'TEXT' && visible(n, f) && /^(Foto|Logo)$/.test(n.characters.trim()));
  if (cardTitles.length) r.issues.push('text Foto/Logo: ' + cardTitles.map(n => n.id).join(','));
  // visible button texts outside a menu
  const btnTexts = f.findAll(n => n.type === 'TEXT' && visible(n, f) && (BTN_TEXTS.includes(n.characters.trim()) || (canChange(f.name) && n.characters.trim() === 'Remover')) && !inMenu(n));
  if (btnTexts.length) r.issues.push('button text outside menu: ' + btnTexts.map(n => n.characters + '@' + n.id).join(','));
  // ImageUpload-like leftovers: Icon/upload or Icon/trash-2 in profile/general frames
  if (canChange(f.name)) {
    const ups = f.findAll(n => n.type === 'INSTANCE' && /^Icon\/(upload|trash-2)$/.test(setName(n)) && visible(n, f) && !inMenu(n));
    if (ups.length) r.issues.push('upload/trash icon outside menu: ' + ups.map(n => setName(n) + '@' + n.id).join(','));
  }
  // menus
  const menus = f.findAll(n => n.type === 'INSTANCE' && /^DropdownMenu(Content)?$/.test(setName(n)) && visible(n, f) && !(n.parent && n.parent.type === 'INSTANCE' && /^DropdownMenu/.test(setName(n.parent))));
  r.menus = menus.map(m => { const mb = R(m); return { set: setName(m), id: m.id, x: Math.round(mb.x - fb.x), y: Math.round(mb.y - fb.y), w: Math.round(mb.width), h: Math.round(mb.height), items: m.findAll(n => n.type === 'TEXT' && visible(n, f)).map(t => t.characters), inside: within(mb, fb) }; });
  // all visible texts inside the frame
  const outText = f.findAllWithCriteria({ types: ['TEXT'] }).filter(n => visible(n, f) && !within(R(n), fb));
  if (outText.length) r.issues.push('text outside frame: ' + outText.map(n => n.id).join(','));
  // raw solid paints on nodes not inside an instance
  const raw = f.findAll(n => { for (let p = n.parent; p && p.id !== f.id; p = p.parent) if (p.type === 'INSTANCE') return false; return n.type !== 'INSTANCE' || true; })
    .filter(n => visible(n, f) && ['fills', 'strokes'].some(k => Array.isArray(n[k]) && n[k].some(p => p.type === 'SOLID' && p.visible !== false && !(p.boundVariables && p.boundVariables.color))));
  r.rawPaints = raw.map(n => n.type + ':' + n.name + ':' + n.id);
  // small controls in 390 frames (step 12): Button, Input, TabsTrigger, Select instances under 44px, outside the header's own touch target
  if (r.w === 390) {
    const small = f.findAll(n => n.type === 'INSTANCE' && visible(n, f) && /^(Button|Input|Textarea|SelectTrigger|TabsTrigger|StatusChip|SidebarMenuButton|DropdownMenuItem)$/.test(setName(n)) && n.height < 44 && n.height > 20);
    r.small = small.map(n => { let tt = false; for (let p = n.parent; p; p = p.parent) if (p.name === 'touch-target' && p.height >= 44) tt = true; return setName(n) + ':' + n.name + ':' + Math.round(n.height) + (tt ? '(in 44 target)' : ''); });
  }
  r.instancesWithoutMain = f.findAll(n => n.type === 'INSTANCE' && !n.mainComponent).length;
  if (r.instancesWithoutMain) r.issues.push('instances without main');
  out.frames.push(r);
}
out.count = frames.length;
out.withIssues = out.frames.filter(r => r.issues.length).map(r => r.id + ' ' + r.name + ': ' + r.issues.join(' | '));
return out;
