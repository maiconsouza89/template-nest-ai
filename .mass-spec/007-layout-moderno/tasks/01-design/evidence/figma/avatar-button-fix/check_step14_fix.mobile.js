// Conferência da correção do passo 14 (reviews/avatar-button.md, achado 1 e observação 7), só leitura.
// É o check_step14.tpl.js de evidence/figma/avatar-button/, com a parte 7 acrescentada:
// "Sem nome" do AccountHeader em muted-foreground (variante name=empty), "Sem nome" do menu da conta em
// muted-foreground, e a mesma foto da Ana no cabeçalho e no menu lateral dos quadros da conta.
// As partes 1 a 5 repetem a conferência do passo 13 (check_step13.tpl.js); a parte 6 é a do passo 14.
const PAGE_ID = '22:6';
const BASE = [["480:59777","register / default / 390",390,844,2719779058],["480:59885","register / invalid / 390",390,844,2959048838],["480:60000","register / submitting / 390",390,844,733290907],["480:60110","register / too-many-attempts / 390",390,844,992394850],["480:60224","register / failed / 390",390,844,700722112],["480:60338","register / email-taken / 390",390,844,2072680791],["480:60452","verify-email / default / 390",390,844,4237958798],["480:60520","verify-email / confirming / 390",390,844,4237958798],["480:60590","verify-email / verified / 390",390,844,907870435],["480:60661","verify-email / failed / 390",390,844,1838513738],["480:60735","verify-email / invalid-link / 390",390,844,3419832068],["480:60809","verify-email / invalid-link-signed-out / 390",390,844,2114960097],["480:60878","login / registered / 390",390,844,1583331900],["480:60990","login / invalid / 390",390,844,3216093540],["480:61103","login / error / 390",390,844,849696945],["480:61213","login / submitting / 390",390,844,734941903],["480:61319","login / password-changed / 390",390,844,1528790172],["480:61431","forgot-password / default / 390",390,844,2198848621],["480:61515","forgot-password / invalid / 390",390,844,401384213],["480:61606","forgot-password / submitting / 390",390,844,1776907608],["480:61692","forgot-password / sent / 390",390,844,4263156428],["480:61784","reset-password / default / 390",390,844,4218265980],["480:61884","reset-password / invalid / 390",390,844,1302529717],["480:61994","reset-password / submitting / 390",390,844,4218265980],["480:62096","reset-password / invalid-link / 390",390,844,3089858087],["464:2709","login / default / 390",390,844,3726018202],["172:300","not-found / default / 390",390,844,3300516888],["343:1520","error / default / 390",390,844,3965340571],["480:63141","home / default / 390",390,844,3358909861],["480:63227","home / menu-open / 390",390,844,1582212195],["480:63313","home / account-menu / 390",390,844,2974417852],["480:63429","home / loading / 390",390,844,3321714746],["480:62165","register-invitation / default / 390",390,844,784762685],["480:62266","accept-invitation / default / 390",390,844,3229094798],["480:62334","accept-invitation / signed-out / 390",390,844,566770117],["480:62409","accept-invitation / other-account / 390",390,844,2737274432],["480:62477","accept-invitation / invalid / 390",390,844,4243735067],["369:832","task-new / default / 390",390,844,1641195103],["464:2077","tasks / with-data / 390",390,882,361912045],["464:2411","task-detail / default / 390",390,844,851220001],["480:71246","task-new / date-picker-open / 390",390,890,3916777598],["480:71404","task-detail / edit / 390",390,874,156208799],["480:71479","task-detail / delete-dialog / 390",390,844,4100708330],["480:71547","tasks / first-use / 390",390,844,1001593337],["465:2278","organization-members / owner / 390",390,2284,3316720776],["480:65804","organization-general / owner / 390",390,844,1174569851],["480:66252","organization-danger / owner / 390",390,844,2111127281],["480:70666","organizations-list / default / 390",390,1748,548709319],["480:70961","new-organization / default / 390",390,844,1420614078],["480:69709","organization-invitations / owner / 390",390,989,1204490145],["480:70992","dialog-transfer / default / 390",390,844,1547299495],["480:71097","dialog-delete / typed / 390",390,844,2611905712],["465:2674","account-security / default / 390",390,1414,2369225196],["480:65426","account-profile / default / 390",390,1032,3502203411],["480:65641","account-danger / default / 390",390,844,1056378207],["480:68683","account-danger / confirm-orgs / 390",390,844,3079093428],["480:62548","account-profile / with-photo / 390",390,1032,3018177684],["480:62766","account-profile / crop-photo / 390",390,1032,3983043082],["480:67736","organization-general / with-logo / 390",390,844,2445507435],["480:68190","organization-general / crop-logo / 390",390,844,253592501],["464:2891","getting-started / invitations / 390",390,844,2043537450],["465:3254","shell / menu-open / 390",390,844,141768707]];
const NEW_FRAMES = PAGE_ID === '22:6'
  ? [['account-profile / photo-menu / 390', 'Conta', 'Perfil e foto']]
  : [['account-profile / photo-menu / 1440', 'Conta', 'Perfil e foto'], ['organization-general / logo-menu / 1440', 'Organizações', 'Geral e logo']];
const HEADER_SETS = { '557:2725': 'AccountHeader', '557:2917': 'OrganizationHeader' };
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
const grow = (b, d) => ({ x: b.x - d, y: b.y - d, width: b.width + 2 * d, height: b.height + 2 * d });
const isVisible = (n, root) => { for (let p = n; p && p !== root.parent; p = p.parent) if (p.visible === false) return false; return true; };
const compName = async (i) => { const mc = await i.getMainComponentAsync(); if (!mc) return null; return mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name; };
const setId = async (i) => { const mc = await i.getMainComponentAsync(); if (!mc) return null; return mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.id : mc.id; };

// 1. Sections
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
// 2. Lista de antes: ids e nomes; os únicos quadros novos são os três do passo
const baseMap = new Map(BASE.map(b => [b[0], b]));
const nowMap = new Map(frames.map(f => [f.id, f]));
const missingIds = BASE.filter(b => !nowMap.has(b[0])).map(b => b[0] + ' ' + b[1]);
const newIds = frames.filter(f => !baseMap.has(f.id)).map(f => f.id + ' ' + f.name);
const renamed = frames.filter(f => baseMap.has(f.id) && baseMap.get(f.id)[1] !== f.name).map(f => [f.id, baseMap.get(f.id)[1], f.name]);
const resized = frames.filter(f => baseMap.has(f.id) && (baseMap.get(f.id)[2] !== Math.round(f.width) || baseMap.get(f.id)[3] !== Math.round(f.height))).map(f => [f.name, baseMap.get(f.id)[3] + '→' + Math.round(f.height)]);
const hash = (f) => { const texts = f.findAllWithCriteria({ types: ['TEXT'] }).filter(t => t.visible).map(t => t.characters).sort().join('|'); let h = 5381; for (let i = 0; i < texts.length; i++) h = ((h * 33) ^ texts.charCodeAt(i)) >>> 0; return h; };
const textChanged = frames.filter(f => baseMap.has(f.id) && baseMap.get(f.id)[4] !== hash(f)).map(f => f.name);
const newFrames = NEW_FRAMES.map(([name, feat, flow]) => { const t = table.find(x => x[1] === name); return { name, id: t ? t[0] : null, inFlow: !!t && t[2] === feat && t[3] === flow }; });
// 3. Sobreposição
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
const orderErrors = [];
for (const feat of secs) for (const flow of feat.children) {
  const fr = flow.children.filter(c => c.type === 'FRAME');
  if (new Set(fr.map(f => Math.round(f.y))).size > 1) orderErrors.push(['fora da linha', flow.name]);
  const first = fr.slice().sort((a, b) => a.x - b.x)[0];
  const def = fr.find(f => /\/ (default|owner|with-data|empty|organization|getting-started-1|collapse-sidebar|account-menu|organization-menu|edit|delete-dialog|menu-open|invitations) \//.test(f.name));
  if (def && first.id !== def.id) orderErrors.push(['padrão não é o primeiro', feat.name, flow.name, first.name, def.name]);
}
// 4. Trilha dos primeiros passos (passo 13)
const trails = [];
for (const f of frames.filter(f => f.name.startsWith('getting-started / '))) {
  const t = []; for (const i of f.findAllWithCriteria({ types: ['INSTANCE'] })) if (await compName(i) === 'GettingStartedSteps') t.push(i);
  if (t.length !== 1) { trails.push([f.name, 'trilhas: ' + t.length]); continue; }
  const steps = t[0].children.filter(c => c.type === 'INSTANCE'); const sb = steps.map(s => box(s));
  const form = t[0].parent.children.filter(c => c.id !== t[0].id && c.visible); const tb = box(t[0]);
  trails.push([f.name, steps.length, new Set(sb.map(b => Math.round(b.y))).size === 1, sb.every((b, i) => i === 0 || b.x > sb[i - 1].x), form.every(c => box(c).y >= tb.y + tb.height)]);
}
// 5. Passos 11 e 12
const names = {}; for (const f of frames) (names[f.name] = names[f.name] || []).push(f.id);
const dupNames = Object.entries(names).filter(([, v]) => v.length > 1);
let detached = 0; const textOut = []; let withShell = 0, withAuth = 0; const neither = [];
const FIELD = new Set(['Input', 'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup', 'DatePickerTrigger', 'TimeInput']);
const CONTROL = new Set(['Button', 'SidebarMenuButton', 'CommandTrigger', 'DropdownMenuItem', 'DropdownMenuSubTrigger', 'Input', 'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup', 'DatePickerTrigger', 'TimeInput', 'StatusChip', 'TaskListItem', 'TabsTrigger', 'CalendarDay', 'OrganizationSwitcher', 'UserMenu', 'Checkbox', 'Switch', 'RadioGroupItem', 'Link', 'Toggle', 'SelectItem', 'CommandItem', 'Tabs']);
const fieldFails = []; let fieldCount = 0; const controlFails = []; let controlCount = 0; const touchTargets = [];
const metaByFrame = new Map();
for (const f of frames) {
  for (const n of f.findAll(() => true)) if ('detachedInfo' in n && n.detachedInfo) detached++;
  const fbx = box(f);
  for (const t of f.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!isVisible(t, f)) continue; const b = t.absoluteBoundingBox; if (!b) continue;
    if (!inside(b, fbx)) textOut.push([f.id, t.id, t.characters.slice(0, 30)]);
  }
  const meta = []; for (const i of f.findAllWithCriteria({ types: ['INSTANCE'] })) meta.push({ i, c: await compName(i), s: await setId(i) });
  metaByFrame.set(f.id, meta);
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
    if (i.height >= 44 - 0.01) continue;
    // O botão de câmera do cabeçalho tem 32px visíveis numa área de toque de 44px (spec.md, Premissas).
    const hit = i.parent && i.parent.name === 'touch-target' ? i.parent : null;
    if (hit && hit.width >= 44 - 0.01 && hit.height >= 44 - 0.01) { touchTargets.push([f.name, i.name, r(i.height), r(hit.width) + 'x' + r(hit.height)]); continue; }
    controlFails.push([f.name, i.id, c, r(i.width) + 'x' + r(i.height)]);
  }
}
const dialogs = [];
if (isMobile) for (const id of ['480:71479', '480:70992', '480:71097', '480:68683']) {
  const f = await figma.getNodeByIdAsync(id);
  const layer = f.findOne(n => 'fills' in n && n !== f && Math.abs(n.width - f.width) < 1 && n.height >= f.height - 1 && Array.isArray(n.fills) && n.fills.some(p => p.visible !== false && p.boundVariables && p.boundVariables.color));
  dialogs.push([f.name, layer ? layer.fills.map(p => p.opacity) : null]);
}
// 6. Passo 14: cabeçalho de 64px, botão de câmera, sem card Foto/Logo
const SIDE = /^(Enviar foto|Trocar foto|Enviar logo|Trocar logo|Remover)$/;
const step14 = { areaFrames: 0, headers: [], cardFails: [], sideButtonFails: [], avatarFails: [], buttonFails: [], buttonOnOtherTabs: [], buttons: [], lines: [] };
for (const f of frames) {
  const meta = metaByFrame.get(f.id);
  const heads = meta.filter(m => HEADER_SETS[m.s]);
  const oldHead = f.findOne(n => n.type === 'FRAME' && (n.name === 'AccountHeader' || n.name === 'OrganizationHeader'));
  if (!heads.length && !oldHead) continue;
  step14.areaFrames++;
  if (oldHead) step14.headers.push([f.name, 'cabeçalho antigo (FRAME) ainda presente']);
  if (heads.length !== 1) { step14.headers.push([f.name, 'cabeçalhos: ' + heads.length]); continue; }
  const head = heads[0].i; const hmc = await head.getMainComponentAsync();
  const pageName = f.name.split(' / ')[0], stateName = f.name.split(' / ')[1];
  const editableArea = pageName === 'account-profile' || pageName === 'organization-general';
  const canChange = editableArea && !['unverified', 'no-javascript', 'member'].includes(stateName);
  // card Foto ou Logo
  for (const m of meta) if (m.c === 'SettingsCard' && isVisible(m.i, f)) {
    const title = m.i.findOne(n => n.type === 'TEXT' && n.name === 'title');
    if (title && /^(Foto|Logo)$/.test(title.characters)) step14.cardFails.push([f.name, m.i.id, title.characters]);
  }
  // botão com texto de envio ou remoção fora de um menu; "Remover" só nas abas Perfil e Geral
  for (const t of f.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!isVisible(t, f) || !SIDE.test(t.characters)) continue;
    if (t.characters === 'Remover' && !editableArea) continue;
    let inMenu = false; for (let p = t.parent; p && p !== f; p = p.parent) if (p.type === 'INSTANCE' && meta.find(m => m.i.id === p.id && m.c === 'DropdownMenuContent')) inMenu = true;
    if (!inMenu) step14.sideButtonFails.push([f.name, t.id, t.characters]);
  }
  // avatar de 64px
  const av = head.findOne(n => n.type === 'INSTANCE' && (n.name === 'Avatar' || n.name === 'OrganizationAvatar'));
  if (!av || Math.round(av.width) !== 64 || Math.round(av.height) !== 64) step14.avatarFails.push([f.name, av ? r(av.width) + 'x' + r(av.height) : 'sem avatar']);
  // botão de câmera
  const btns = head.findAll(n => n.type === 'INSTANCE' && /^(Enviar|Alterar) (foto|logo)$/.test(n.name) && isVisible(n, f));
  if (!canChange) { if (btns.length) step14.buttonOnOtherTabs.push([f.name, btns.map(b => b.name).join(',')]); }
  else if (btns.length !== 1) step14.buttonFails.push([f.name, 'botões: ' + btns.length]);
  else {
    const b = btns[0]; const hit = b.parent && b.parent.name === 'touch-target' ? b.parent : null;
    const target = hit || b; const zone = grow(box(av), 8);
    const within = inside(box(target), zone);
    const touchOk = !isMobile || (hit ? hit.width >= 44 - 0.01 && hit.height >= 44 - 0.01 : b.height >= 44 - 0.01);
    const corner = box(b).x + box(b).width / 2 > box(av).x + box(av).width / 2 && box(b).y + box(b).height / 2 > box(av).y + box(av).height / 2;
    const row = [f.name, b.name, r(b.width) + 'px', hit ? 'toque ' + r(hit.width) + 'x' + r(hit.height) : '-', within, touchOk, corner];
    step14.buttons.push(row);
    if (!within || !touchOk || !corner) step14.buttonFails.push(row);
  }
  const line = head.findOne(n => n.type === 'TEXT' && n.name === 'line');
  if (line && isVisible(line, f)) step14.lines.push([f.name, line.characters]);
  step14.headers.push([f.name, hmc.name]);
}
// 7. Correção: "Sem nome" e as fotos de exemplo da conta
const PHOTO = '55bfecdb5fa5472585c8d26b17f144b3f5fb5845';
const MUTED = 'VariableID:24:14';
const fillVar = (t) => t.fills && t.fills[0] && t.fills[0].boundVariables && t.fills[0].boundVariables.color ? t.fills[0].boundVariables.color.id : null;
const fix = { noNameHeaders: [], noNameFails: [], sidebarNoName: [], sidebarNoNameFails: [], photoRows: [], photoFails: [] };
for (const f of frames) {
  const meta = metaByFrame.get(f.id);
  for (const m of meta.filter(m => m.s === '557:2725')) {
    const nm = m.i.findOne(n => n.type === 'TEXT' && n.name === 'name');
    const empty = m.i.mainComponent.name.includes('name=empty');
    if (nm.characters === 'Sem nome' || empty) {
      fix.noNameHeaders.push([f.name, m.i.mainComponent.name.replace(/image=|button=|state=|line=|name=/g, ''), nm.characters, fillVar(nm) === MUTED]);
      if (!(empty && nm.characters === 'Sem nome' && fillVar(nm) === MUTED)) fix.noNameFails.push([f.name, nm.characters, empty, fillVar(nm)]);
    }
  }
  for (const m of meta.filter(m => m.c === 'UserMenu')) for (const t of m.i.findAll(n => n.type === 'TEXT' && n.characters === 'Sem nome')) {
    fix.sidebarNoName.push([f.name, fillVar(t) === MUTED]);
    if (fillVar(t) !== MUTED) fix.sidebarNoNameFails.push([f.name, t.id, fillVar(t)]);
  }
  if (!/^account-/.test(f.name)) continue;
  const head = meta.find(m => m.s === '557:2725');
  if (!head) continue;
  const hImage = head.i.mainComponent.name.includes('image=true');
  const hImg = head.i.findOne(n => n.name === 'avatar-image');
  const hHash = hImage && hImg ? hImg.fills.map(p => p.imageHash).join(',') : null;
  const um = meta.find(m => m.c === 'UserMenu');
  const sAv = um ? um.i.findOne(n => n.type === 'INSTANCE' && n.mainComponent && n.mainComponent.parent && n.mainComponent.parent.id === '104:266') : null;
  const sImage = sAv ? sAv.mainComponent.name.includes('image=true') : null;
  const sImg = sAv && sImage ? sAv.findOne(n => n.name === 'avatar-image') : null;
  const sHash = sImg ? sImg.fills.map(p => p.imageHash).join(',') : null;
  const mustHavePhoto = /^account-(security|danger) \//.test(f.name);
  const ok = (!hImage || hHash === PHOTO) && (sAv === null || (sImage === hImage && (!sImage || sHash === PHOTO))) && (!mustHavePhoto || hImage);
  const row = [f.name.replace(/ \/ (1440|390)$/, m => m), hImage, sAv ? sImage : '-', ok];
  fix.photoRows.push(row);
  if (!ok) fix.photoFails.push([f.name, hImage, hHash, sImage, sHash]);
}
return {
  fix,
  page: page.name, frames: frames.length, base: BASE.length, sectionErrors, flowCounts,
  missingIds, newIds, newFrames, renamed, resized, textChanged, overlaps, orderErrors, trails,
  dupNames, detached, textOut, withShell, withAuth, neither, fieldCount, fieldFails, controlCount, controlFails, touchTargets, dialogs,
  step14, table,
};
