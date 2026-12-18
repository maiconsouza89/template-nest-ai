// Conferência complementar, só leitura, uma vez por página de telas (PAGE_ID '22:5' ou '22:6').
// a) Todo PasswordInput: o botão "Mostrar/Esconder senha" dentro do campo, sem cobrir o texto do valor.
// b) Celular com sessão: instâncias fora da lista de controles abaixo de 44px, textos com link ou sublinhado,
//    e os itens da lista de organizações (480:70666).
const PAGE_ID = '22:6';
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const frames = [];
for (const s of page.children) if (s.type === 'SECTION') for (const f of s.children) if (f.type === 'FRAME') frames.push(f);
const compName = async (i) => { const mc = await i.getMainComponentAsync(); if (!mc) return null; return mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name; };
const isVisible = (n, root) => { for (let p = n; p && p !== root.parent; p = p.parent) if (p.visible === false) return false; return true; };
const r = (v) => Math.round(v * 10) / 10;
const inside = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;
const overlap = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;

const pw = {}; const pwFails = []; const pwButtons = {};
const CONTROL = new Set(['Button', 'SidebarMenuButton', 'CommandTrigger', 'DropdownMenuItem', 'DropdownMenuSubTrigger', 'Input',
  'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup', 'DatePickerTrigger', 'TimeInput', 'StatusChip', 'TaskListItem',
  'TabsTrigger', 'CalendarDay', 'OrganizationSwitcher', 'UserMenu', 'Slider']);
const otherSmall = {}; const linkTexts = []; let orgItems = null; const sampleOtherSmall = {};
for (const f of frames) {
  const insts = f.findAllWithCriteria({ types: ['INSTANCE'] });
  const meta = []; for (const i of insts) meta.push({ i, c: await compName(i) });
  const cmap = new Map(meta.map(m => [m.i.id, m.c]));
  const hasAuth = meta.some(m => m.c === 'AuthSplit');
  for (const { i, c } of meta) {
    if (c !== 'PasswordInput' || !isVisible(i, f)) continue;
    pw[f.id] = (pw[f.id] || 0) + 1;
    const ib = i.absoluteBoundingBox;
    const btns = i.findAll(n => n.type === 'INSTANCE' && /senha/i.test(n.name) && n.visible);
    const texts = i.findAllWithCriteria({ types: ['TEXT'] }).filter(t => t.visible);
    if (btns.length !== 1) { pwFails.push([f.name, i.id, 'botões=' + btns.length]); continue; }
    const b = btns[0]; const bb = b.absoluteBoundingBox;
    const k = (hasAuth ? 'auth ' : 'shell ') + b.name + ' ' + r(b.width) + 'x' + r(b.height) + ' em campo h=' + r(i.height);
    pwButtons[k] = (pwButtons[k] || 0) + 1;
    if (!inside(bb, ib)) pwFails.push([f.name, i.id, b.id, 'botão fora do campo']);
    for (const t of texts) if (overlap(t.absoluteBoundingBox, bb)) pwFails.push([f.name, i.id, b.id, 'botão sobre o texto ' + t.characters.slice(0, 20)]);
    if (Math.round(f.width) === 390 && b.height < 44 - 0.01) pwFails.push([f.name, i.id, b.id, 'botão ' + r(b.width) + 'x' + r(b.height) + ' no celular']);
  }
  const session = PAGE_ID === '22:6' && !hasAuth && !/^(not-found|error) /.test(f.name);
  if (!session) continue;
  for (const { i, c } of meta) {
    if (!isVisible(i, f) || CONTROL.has(c) || /^Icon\//.test(c) || i.height >= 44 - 0.01) continue;
    // dentro de um controle não conta
    let inCtrl = false; for (let p = i.parent; p && p !== f; p = p.parent) if (CONTROL.has(cmap.get(p.id))) { inCtrl = true; break; }
    if (inCtrl) continue;
    const k = c + ' (' + i.name + ')'; otherSmall[k] = (otherSmall[k] || 0) + 1; if (!sampleOtherSmall[k]) sampleOtherSmall[k] = [f.name, i.id, r(i.width) + 'x' + r(i.height)];
  }
  for (const t of f.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!isVisible(t, f)) continue;
    const segs = t.getStyledTextSegments(['hyperlink', 'textDecoration']);
    if (segs.some(s => s.hyperlink || s.textDecoration === 'UNDERLINE')) {
      let p = t.parent; linkTexts.push([f.name, t.id, t.characters.slice(0, 30), r(t.height), p.name, r(p.height)]);
    }
  }
  if (f.id === '480:70666') {
    const list = f.findOne(n => n.name === 'OrganizationList');
    orgItems = list ? list.children.map(c => [c.id, c.type, c.name, r(c.width) + 'x' + r(c.height), c.minHeight]) : 'sem OrganizationList';
  }
}
return { page: page.name, pwInstances: Object.values(pw).reduce((a, b) => a + b, 0), pwFrames: Object.keys(pw), pwButtons, pwFails, otherSmall, sampleOtherSmall, linkTexts, orgItems };
