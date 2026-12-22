// Conferência do passo 13 (plan.md), "Ao fim", só leitura. Rodado por use_figma uma vez por página de telas.
// PAGE_ID = '22:5' (computador) ou '22:6' (celular). BASE é a lista de antes do passo (base-desktop.json ou
// base-mobile.json): [id, nome, largura, altura, hash dos textos visíveis]. Gerado por make_check.py.
const PAGE_ID = '__PAGE__';
const BASE = __BASE__;
const FEATURES = {
  'Autenticação': ['Entrar', 'Criar conta', 'Confirmar o email', 'Esqueci a senha', 'Redefinir a senha'],
  'Convites': ['Cadastro a convite', 'Aceitar convite'],
  'Shell': ['Início', 'Menu lateral', 'Menu da conta e tema', 'Seletor de organização', 'Página não encontrada e erro'],
  'Tarefas': ['Lista', 'Criar tarefa', 'Ver tarefa', 'Editar tarefa', 'Excluir tarefa'],
  'Organizações': ['Lista', 'Criar organização', 'Geral e logo', 'Membros', 'Convites da organização', 'Zona de perigo'],
  'Conta': ['Perfil e foto', 'Segurança', 'Zona de perigo'],
  'Paleta de comandos': ['Paleta', 'Atalhos'],
  'Primeiros passos': ['Etapas', 'Cartão no menu lateral'],
};
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const isMobile = PAGE_ID === '22:6';
const r = (v) => Math.round(v * 10) / 10;
const box = (n) => n.absoluteBoundingBox;
const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const inside = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;
const isVisible = (n, root) => { for (let p = n; p && p !== root.parent; p = p.parent) if (p.visible === false) return false; return true; };
const compName = async (i) => { const mc = await i.getMainComponentAsync(); if (!mc) return null; return mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name; };

// 1. Sections: primeiro nível = funcionalidade; dentro, só Sections de fluxo; todo quadro numa Section de fluxo
const sectionErrors = []; const table = []; const flowCounts = [];
const top = page.children;
for (const n of top) {
  if (n.type === 'SECTION') { if (!FEATURES[n.name]) sectionErrors.push(['top section fora da lista', n.id, n.name]); }
  else if (!(n.type === 'FRAME' && n.name === 'Conventions')) sectionErrors.push(['nó solto na página', n.id, n.type, n.name]);
}
const frames = [];
for (const feat of top.filter(n => n.type === 'SECTION')) {
  for (const flow of feat.children) {
    if (flow.type !== 'SECTION') { sectionErrors.push(['nó solto na funcionalidade', feat.name, flow.id, flow.type, flow.name]); continue; }
    if (!(FEATURES[feat.name] || []).includes(flow.name)) sectionErrors.push(['fluxo fora da lista', feat.name, flow.name]);
    if (!inside(box(flow), box(feat))) sectionErrors.push(['fluxo fora da funcionalidade', feat.name, flow.name]);
    const fr = flow.children.filter(c => c.type === 'FRAME');
    if (flow.children.length !== fr.length) sectionErrors.push(['nó que não é quadro no fluxo', feat.name, flow.name]);
    if (!fr.length) sectionErrors.push(['fluxo vazio', feat.name, flow.name]);
    flowCounts.push([feat.name, flow.name, fr.length]);
    for (const f of fr) {
      if (!inside(box(f), box(flow))) sectionErrors.push(['quadro fora do fluxo', f.id, f.name]);
      frames.push(f); table.push([f.id, f.name, feat.name, flow.name]);
    }
  }
}
// 2. Mesma lista de antes (ids e nomes), mesma contagem; textos iguais fora dos getting-started
const baseMap = new Map(BASE.map(b => [b[0], b]));
const nowMap = new Map(frames.map(f => [f.id, f]));
const missingIds = BASE.filter(b => !nowMap.has(b[0])).map(b => b[0] + ' ' + b[1]);
const newIds = frames.filter(f => !baseMap.has(f.id)).map(f => f.id + ' ' + f.name);
const renamed = frames.filter(f => baseMap.has(f.id) && baseMap.get(f.id)[1] !== f.name).map(f => [f.id, baseMap.get(f.id)[1], f.name]);
const resized = frames.filter(f => baseMap.has(f.id) && (baseMap.get(f.id)[2] !== Math.round(f.width) || baseMap.get(f.id)[3] !== Math.round(f.height))).map(f => [f.id, f.name, Math.round(f.width) + 'x' + Math.round(f.height)]);
const hash = (f) => { const texts = f.findAllWithCriteria({ types: ['TEXT'] }).filter(t => t.visible).map(t => t.characters).sort().join('|'); let h = 5381; for (let i = 0; i < texts.length; i++) h = ((h * 33) ^ texts.charCodeAt(i)) >>> 0; return h; };
const textChanged = frames.filter(f => baseMap.has(f.id) && baseMap.get(f.id)[4] !== hash(f)).map(f => f.name);
// 3. Sobreposição entre quadros, entre fluxos e entre funcionalidades
const overlaps = [];
const fb = frames.map(f => [f, box(f)]);
for (let i = 0; i < fb.length; i++) for (let j = i + 1; j < fb.length; j++) if (overlap(fb[i][1], fb[j][1])) overlaps.push([fb[i][0].name, fb[j][0].name]);
const secs = top.filter(n => n.type === 'SECTION');
const conv = top.find(n => n.name === 'Conventions');
for (let i = 0; i < secs.length; i++) {
  if (conv && overlap(box(conv), box(secs[i]))) overlaps.push(['Conventions', secs[i].name]);
  for (let j = i + 1; j < secs.length; j++) if (overlap(box(secs[i]), box(secs[j]))) overlaps.push([secs[i].name, secs[j].name]);
  const fl = secs[i].children;
  for (let a = 0; a < fl.length; a++) for (let b = a + 1; b < fl.length; b++) if (overlap(box(fl[a]), box(fl[b]))) overlaps.push([secs[i].name + '/' + fl[a].name, fl[b].name]);
}
// 3b. Ordem no fluxo: em linha (mesmo y), x crescente, o padrão primeiro
const orderErrors = [];
for (const feat of secs) for (const flow of feat.children) {
  const fr = flow.children.filter(c => c.type === 'FRAME');
  const ys = new Set(fr.map(f => Math.round(f.y)));
  if (ys.size > 1) orderErrors.push(['fora da linha', flow.name]);
  const first = fr.slice().sort((a, b) => a.x - b.x)[0];
  const def = fr.find(f => /\/ (default|owner|with-data|empty|organization|getting-started-1|collapse-sidebar|account-menu|organization-menu|edit|delete-dialog|menu-open|invitations) \//.test(f.name));
  if (def && first.id !== def.id) orderErrors.push(['padrão não é o primeiro', feat.name, flow.name, first.name, def.name]);
}
// 4. Trilha dos primeiros passos
const trails = [];
for (const f of frames.filter(f => f.name.startsWith('getting-started / '))) {
  const insts = f.findAllWithCriteria({ types: ['INSTANCE'] });
  const t = [];
  for (const i of insts) if (await compName(i) === 'GettingStartedSteps') t.push(i);
  if (t.length !== 1) { trails.push([f.name, 'trilhas: ' + t.length]); continue; }
  const trail = t[0];
  const steps = trail.children.filter(c => c.type === 'INSTANCE');
  const sb = steps.map(s => box(s));
  const sameY = new Set(sb.map(b => Math.round(b.y))).size === 1;
  const growingX = sb.every((b, i) => i === 0 || b.x > sb[i - 1].x);
  const markers = steps.map(s => box(s.findOne(n => n.name === 'marker')));
  const markersSameY = new Set(markers.map(b => Math.round(b.y))).size === 1;
  const slot = trail.parent;
  const form = slot.children.filter(c => c.id !== trail.id && c.visible);
  const tb = box(trail);
  const above = form.every(c => box(c).y >= tb.y + tb.height);
  const states = [];
  for (const s of steps) { const mc = await s.getMainComponentAsync(); states.push(mc.name.replace('state=', '') + ':' + (s.findOne(n => n.name === 'label' && n.visible) || { characters: '-' }).characters); }
  const vis = steps.flatMap(s => s.findAll(n => n.type === 'TEXT' && isVisible(n, f)));
  const clipped = vis.filter(n => !inside(box(n), box(f))).length;
  const mc = await trail.getMainComponentAsync();
  trails.push({ frame: f.name, trail: trail.id, variant: mc.name, steps: steps.length, sameY, markersSameY, growingX, above, inFrame: inside(tb, box(f)), clippedTexts: clipped, x: sb.map(b => r(b.x - box(f).x)), y: r(tb.y - box(f).y), w: r(tb.width), states });
}
// 5. O que os passos 11 e 12 conferiam (check_step12.js, resumido)
const names = {}; for (const f of frames) (names[f.name] = names[f.name] || []).push(f.id);
const dupNames = Object.entries(names).filter(([, v]) => v.length > 1);
let detached = 0; const textOut = []; let withShell = 0, withAuth = 0; const neither = [];
const FIELD = new Set(['Input', 'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup', 'DatePickerTrigger', 'TimeInput']);
const CONTROL = new Set(['Button', 'SidebarMenuButton', 'CommandTrigger', 'DropdownMenuItem', 'DropdownMenuSubTrigger', 'Input', 'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup', 'DatePickerTrigger', 'TimeInput', 'StatusChip', 'TaskListItem', 'TabsTrigger', 'CalendarDay', 'OrganizationSwitcher', 'UserMenu', 'Checkbox', 'Switch', 'RadioGroupItem', 'Link', 'Toggle', 'SelectItem', 'CommandItem', 'Tabs']);
const fieldFails = []; let fieldCount = 0; const controlFails = []; let controlCount = 0;
for (const f of frames) {
  for (const n of f.findAll(() => true)) if ('detachedInfo' in n && n.detachedInfo) detached++;
  const fbx = box(f);
  for (const t of f.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!isVisible(t, f)) continue; const b = t.absoluteBoundingBox; if (!b) continue;
    if (!inside(b, fbx)) textOut.push([f.id, t.id, t.characters.slice(0, 30)]);
  }
  const meta = []; for (const i of f.findAllWithCriteria({ types: ['INSTANCE'] })) meta.push({ i, c: await compName(i) });
  const cmap = new Map(meta.map(m => [m.i.id, m.c]));
  const hasAuth = meta.some(m => m.c === 'AuthSplit'); const hasShell = meta.some(m => m.c === 'ShellFrame' || m.c === 'Shell Frame');
  if (hasAuth) withAuth++; if (hasShell) withShell++; if (!hasAuth && !hasShell) neither.push(f.name);
  if (hasAuth) for (const { i, c } of meta) {
    if (!FIELD.has(c) || !isVisible(i, f)) continue;
    let inner = false; for (let p = i.parent; p && p !== f; p = p.parent) if (p.type === 'INSTANCE' && FIELD.has(cmap.get(p.id))) inner = true;
    if (inner) continue; fieldCount++;
    if (i.height < 44 - 0.01) fieldFails.push([f.name, i.id, c, r(i.height)]);
  }
  if (isMobile && Math.round(f.width) === 390 && !hasAuth && !/^(not-found|error) /.test(f.name)) for (const { i, c } of meta) {
    if (!isVisible(i, f) || !CONTROL.has(c)) continue; controlCount++;
    if (i.height < 44 - 0.01) controlFails.push([f.name, i.id, c, r(i.width) + 'x' + r(i.height)]);
  }
}
const dialogs = [];
if (isMobile) for (const id of ['480:71479', '480:70992', '480:71097', '480:68683']) {
  const f = await figma.getNodeByIdAsync(id);
  const layer = f.findOne(n => 'fills' in n && n !== f && Math.abs(n.width - f.width) < 1 && n.height >= f.height - 1 && Array.isArray(n.fills) && n.fills.some(p => p.visible !== false && p.boundVariables && p.boundVariables.color));
  dialogs.push([f.name, layer ? layer.name : null, layer ? layer.fills.map(p => p.opacity) : null]);
}
return {
  page: page.name, frames: frames.length, base: BASE.length, sectionErrors, flowCounts,
  missingIds, newIds, renamed, resized, textChanged, overlaps, orderErrors, trails,
  dupNames, detached, textOut, withShell, withAuth, neither, fieldCount, fieldFails, controlCount, controlFails, dialogs, table,
};
