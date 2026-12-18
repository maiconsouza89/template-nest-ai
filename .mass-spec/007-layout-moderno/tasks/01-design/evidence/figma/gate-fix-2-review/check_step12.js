// Conferência do passo 12 (plan.md), "Ao fim", só leitura. Rodado por use_figma uma vez por página de telas.
// PAGE_ID = '22:5' (computador) ou '22:6' (celular). A lista id → nome dos quadros sai em frameList e é
// comparada fora do Figma (compare.py) com round-02/desktop.tsv e mobile.tsv e com a tabela de frames do report.md.
const PAGE_ID = '22:6';
// Na rodada do computador, a parte 2 também contou os Input/PasswordInput fora do AuthSplit por altura (shellFieldHeights).
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);

const frames = [];
for (const s of page.children) if (s.type === 'SECTION') for (const f of s.children) if (f.type === 'FRAME') frames.push(f);

const compName = async (i) => {
  const mc = await i.getMainComponentAsync();
  if (!mc) return null;
  return mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name;
};
const variantName = async (i) => { const mc = await i.getMainComponentAsync(); return mc ? mc.name : null; };
const isVisible = (n, root) => { for (let p = n; p && p !== root.parent; p = p.parent) if (p.visible === false) return false; return true; };
const r = (v) => Math.round(v * 10) / 10;

// 1. Nomes, ids, desanexados, texto fora do quadro
const names = {};
for (const f of frames) (names[f.name] = names[f.name] || []).push(f.id);
const dupNames = Object.entries(names).filter(([, v]) => v.length > 1);
let detached = 0; const detachedIds = [];
const textOut = [];
for (const f of frames) {
  for (const n of f.findAll(() => true)) {
    if ('detachedInfo' in n && n.detachedInfo) { detached++; detachedIds.push(n.id); }
  }
  const fb = f.absoluteBoundingBox;
  for (const t of f.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!isVisible(t, f)) continue;
    const b = t.absoluteBoundingBox; if (!b) continue;
    if (b.x < fb.x - 0.5 || b.y < fb.y - 0.5 || b.x + b.width > fb.x + fb.width + 0.5 || b.y + b.height > fb.y + fb.height + 0.5)
      textOut.push([f.id, t.id, t.characters.slice(0, 30)]);
  }
}

// 2. Quadros com AuthSplit: campos com 44px e texto de 16px
const FIELD = new Set(['Input', 'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup', 'DatePickerTrigger', 'TimeInput']);
const authFrames = []; const fieldFails = []; let fieldCount = 0; const fieldSizes = {};
// 3. Quadros 390 com sessão: controles com 44px
const CONTROL = new Set(['Button', 'SidebarMenuButton', 'CommandTrigger', 'DropdownMenuItem', 'DropdownMenuSubTrigger', 'Input',
  'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup', 'DatePickerTrigger', 'TimeInput', 'StatusChip', 'TaskListItem',
  'TabsTrigger', 'CalendarDay', 'OrganizationSwitcher', 'UserMenu', 'Slider', 'Checkbox', 'Switch', 'RadioGroupItem', 'Link',
  'Toggle', 'SelectItem', 'CommandItem', 'Tabs']);
const sessionFrames = []; const controlFails = []; let controlCount = 0; const namedSmall = []; const iconsOutside = {};
const isMobile = PAGE_ID === '22:6';
for (const f of frames) {
  const insts = f.findAllWithCriteria({ types: ['INSTANCE'] });
  const meta = [];
  for (const i of insts) meta.push({ i, c: await compName(i) });
  const cmap = new Map(meta.map(m => [m.i.id, m.c]));
  const hasAuth = meta.some(m => m.c === 'AuthSplit');
  if (hasAuth) {
    authFrames.push(f.id);
    for (const { i, c } of meta) {
      if (!FIELD.has(c) || !isVisible(i, f)) continue;
      // campo dentro de outro campo (ex.: Input dentro de InputGroup) conta pelo de fora
      let inner = false; for (let p = i.parent; p && p !== f; p = p.parent) if (p.type === 'INSTANCE' && FIELD.has(cmap.get(p.id))) inner = true;
      if (inner) continue;
      fieldCount++;
      const v = await variantName(i);
      const key = c + ' ' + v + ' h=' + r(i.height); fieldSizes[key] = (fieldSizes[key] || 0) + 1;
      const sizes = [...new Set(i.findAllWithCriteria({ types: ['TEXT'] }).filter(t => isVisible(t, f)).map(t => t.fontSize))];
      if (i.height < 44 - 0.01 || sizes.some(s => s !== 16)) fieldFails.push([f.name, i.id, c, v, r(i.height), sizes]);
    }
  }
  const session = isMobile && Math.round(f.width) === 390 && !hasAuth && !/^(not-found|error) /.test(f.name);
  if (session) {
    sessionFrames.push(f.id);
    for (const { i, c } of meta) {
      if (!isVisible(i, f)) continue;
      if (CONTROL.has(c)) {
        controlCount++;
        if (i.height < 44 - 0.01) controlFails.push([f.name, i.id, c, i.name, r(i.width) + 'x' + r(i.height)]);
      } else if (/^Icon\//.test(c)) {
        // ícone fora de qualquer controle: pode ser um alvo de toque solto
        let inCtrl = false;
        for (let p = i.parent; p && p !== f; p = p.parent) { if (CONTROL.has(cmap.get(p.id))) { inCtrl = true; break; } }
        if (!inCtrl) { const k = c + ' in ' + (i.parent && i.parent.name); (iconsOutside[k] = iconsOutside[k] || []).push(i.id); }
      }
    }
    // nós não instância com nome de link, botão, item ou gatilho abaixo de 44px
    for (const n of f.findAll(n => n.type !== 'INSTANCE' && n.type !== 'TEXT' && /link|button|botão|trigger|item|chip|close|fechar/i.test(n.name))) {
      if (!isVisible(n, f)) continue;
      if (n.height < 44 - 0.01) namedSmall.push([f.name, n.id, n.type, n.name, r(n.width) + 'x' + r(n.height)]);
    }
  }
}

// 4. Diálogos do celular: a camada de fundo
const DIALOGS = ['480:71479', '480:70992', '480:71097', '480:68683'];
const dialogs = [];
if (isMobile) for (const id of DIALOGS) {
  const f = await figma.getNodeByIdAsync(id);
  const layers = [];
  for (const n of f.findAll(n => 'fills' in n && Math.abs(n.width - f.width) < 1 && n.height >= f.height - 1 && n !== f)) {
    if (!isVisible(n, f)) continue;
    const fills = Array.isArray(n.fills) ? n.fills.filter(p => p.visible !== false) : [];
    if (!fills.length) continue;
    layers.push({ id: n.id, name: n.name, type: n.type, depth: (() => { let d = 0; for (let p = n.parent; p && p !== f; p = p.parent) d++; return d; })(),
      fills: fills.map(p => ({ type: p.type, opacity: p.opacity, var: p.boundVariables && p.boundVariables.color ? p.boundVariables.color.id : null })), nodeOpacity: n.opacity });
  }
  dialogs.push({ id, name: f.name, layers });
}

return {
  page: page.name, frames: frames.length, dupNames, frameList: frames.map(f => [f.id, f.name, Math.round(f.width), Math.round(f.height)]),
  detached, detachedIds: detachedIds.slice(0, 10), textOut,
  authFrames: authFrames.length, fieldCount, fieldSizes, fieldFails,
  sessionFrames: sessionFrames.length, controlCount, controlFails, namedSmall, iconsOutside, dialogs,
};
