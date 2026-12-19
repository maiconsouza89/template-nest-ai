// Conferência da correção do passo 14 (reviews/avatar-button.md, achado 1 e observação 7), só leitura.
// É o check_step14.tpl.js de evidence/figma/avatar-button/, com a parte 7 acrescentada:
// "Sem nome" do AccountHeader em muted-foreground (variante name=empty), "Sem nome" do menu da conta em
// muted-foreground, e a mesma foto da Ana no cabeçalho e no menu lateral dos quadros da conta.
// As partes 1 a 5 repetem a conferência do passo 13 (check_step13.tpl.js); a parte 6 é a do passo 14.
const PAGE_ID = '22:5';
const BASE = [["461:20837","register / default / 1440",1440,900,3058506418],["461:21340","verify-email / default / 1440",1440,900,3265869742],["480:32208","register / invalid / 1440",1440,900,1095131078],["480:37483","register / submitting / 1440",1440,900,1848135259],["480:37614","register / too-many-attempts / 1440",1440,900,2014138210],["480:37742","register / failed / 1440",1440,900,3147695168],["480:37870","register / email-taken / 1440",1440,900,1159382999],["480:37998","verify-email / invalid-link-signed-out / 1440",1440,900,2741667617],["480:38084","verify-email / failed / 1440",1440,900,640624170],["480:38170","verify-email / verified / 1440",1440,900,1517894691],["480:38258","verify-email / confirming / 1440",1440,900,3265869742],["480:38343","verify-email / invalid-link / 1440",1440,900,3628277252],["480:38434","login / registered / 1440",1440,900,719086844],["461:20447","login / default / 1440",1440,900,1233067290],["461:20583","login / error / 1440",1440,900,2789394417],["461:21102","forgot-password / default / 1440",1440,900,560946445],["461:21207","reset-password / default / 1440",1440,900,1581221948],["461:20712","login / password-shown / 1440",1440,900,535813408],["480:38555","login / invalid / 1440",1440,900,128210436],["480:38683","login / submitting / 1440",1440,900,2821630799],["480:38802","login / password-changed / 1440",1440,900,1597451676],["480:38923","forgot-password / invalid / 1440",1440,900,1804985781],["480:39032","forgot-password / submitting / 1440",1440,900,1110922936],["480:39134","forgot-password / sent / 1440",1440,900,4206882220],["480:39239","reset-password / invalid / 1440",1440,900,1449968597],["480:39361","reset-password / submitting / 1440",1440,900,1581221948],["480:39478","reset-password / invalid-link / 1440",1440,900,2229506215],["171:289","not-found / default / 1440",1440,900,3300516888],["342:3269","error / default / 1440",1440,900,3965340571],["480:29573","home / loading / 1440",1440,900,380227151],["480:29659","home / collapse-sidebar / 1440",1440,900,2627110812],["480:29742","home / no-name / 1440",1440,900,1698231050],["459:19308","home / default / 1440",1440,900,3258960987],["480:31311","home / account-menu / 1440",1440,900,2833992771],["480:31420","home / theme-menu / 1440",1440,900,1165098757],["480:31539","home / organization-menu / 1440",1440,900,2492949377],["480:31657","home / no-organization / 1440",1440,900,1724238695],["480:36487","home / collapsed / 1440",1440,900,1907284456],["461:20975","register-invitation / default / 1440",1440,900,3253329949],["461:21427","accept-invitation / default / 1440",1440,900,2107448782],["480:39596","accept-invitation / signed-out / 1440",1440,900,300608645],["480:39686","accept-invitation / other-account / 1440",1440,900,1022059936],["480:39769","accept-invitation / invalid / 1440",1440,900,3428091035],["452:15345","tasks / with-data / 1440",1440,900,481879009],["452:16411","tasks / first-use / 1440",1440,900,2620495006],["452:16271","tasks / no-results / 1440",1440,900,1495410779],["454:16985","task-new / default / 1440",1440,900,2831324452],["454:16346","task-detail / default / 1440",1440,900,486783199],["452:15866","tasks / deleted-author / 1440",1440,900,770803343],["452:16513","tasks / first-use-member / 1440",1440,900,2481998162],["454:17131","tasks / toast / 1440",1440,900,3108685049],["454:16519","task-detail / no-description / 1440",1440,900,2918423535],["454:16671","task-detail / long-title / 1280",1280,900,973785951],["454:16828","task-detail / narrow / 800",800,900,486783199],["480:28691","tasks / loading / 1440",1440,900,3722111082],["480:29211","tasks / search / 1440",1440,900,3861863602],["480:32342","tasks / sort-menu / 1440",1440,1321,1089216805],["480:32917","tasks / loading-more / 1440",1440,1321,1926499624],["480:66690","task-new / assignee-open / 1440",1440,900,728456519],["480:66849","task-new / date-picker-open / 1440",1440,900,3274382085],["480:67087","task-new / invalid / 1440",1440,900,3290875437],["480:67255","task-new / submitting / 1440",1440,900,2342333259],["480:67403","task-new / failed / 1440",1440,900,2726356834],["480:67552","task-new / no-javascript / 1440",1440,900,3608230699],["480:69099","task-detail / overdue / 1440",1440,900,217212676],["480:69242","task-detail / saved / 1440",1440,900,1217741967],["480:69389","task-detail / delete-dialog / 1440",1440,900,1979584404],["480:69548","task-detail / not-found / 1440",1440,900,2723447522],["480:70238","task-detail / edit / 1440",1440,900,1057803297],["480:70403","task-detail / edit-invalid / 1440",1440,900,3149483718],["457:16963","organizations-list / default / 1440",1440,1046,554443700],["457:17761","organization-general / owner / 1440",1440,900,2676512323],["457:18050","organization-members / owner / 1440",1440,1570,2435112997],["457:19077","organization-invitations / owner / 1440",1440,900,2737378271],["457:19511","organization-danger / owner / 1440",1440,900,2593596329],["480:25740","organizations-list / loading / 1440",1440,900,994359446],["480:26489","organizations-list / empty / 1440",1440,900,3089385536],["480:27205","organizations-list / failed / 1440",1440,900,994597831],["480:27906","organizations-list / deleted / 1440",1440,1009,2153184987],["480:29822","new-organization / default / 1440",1440,900,3186990500],["480:30025","new-organization / invalid / 1440",1440,900,3581107294],["480:30235","new-organization / submitting / 1440",1440,900,2382877651],["480:30440","new-organization / failed / 1440",1440,900,1723544275],["480:35145","organization / not-found / 1440",1440,900,3028200554],["480:35316","organization-general / saved / 1440",1440,900,3612902394],["480:35471","organization-danger / member / 1440",1440,900,4109454092],["480:35622","organization-danger / no-eligible / 1440",1440,900,4042594737],["480:35761","organization-invitations / empty / 1440",1440,900,1773907785],["480:41216","organization-members / member / 1440",1440,1570,3890865148],["480:42161","organization-members / admin / 1440",1440,1570,2339390101],["480:43106","organization-members / row-menu / 1440",1440,1570,3093835743],["480:44064","organization-members / search-empty / 1440",1440,900,3438533209],["480:45033","organization-members / loading-more / 1440",1440,1570,2435112997],["480:45986","organization-members / no-javascript / 1440",1440,1614,3309803728],["480:51652","dialog-invite / default / 1440",1440,1570,2082442039],["480:52636","dialog-invite / error / 1440",1440,1570,603367100],["480:53627","dialog-change-role / default / 1440",1440,1570,2228880609],["480:54604","dialog-change-role / step-down / 1440",1440,1570,4045068613],["480:55589","dialog-remove-member / default / 1440",1440,1570,412520935],["480:56549","dialog-cancel-invitation / default / 1440",1440,900,1053692965],["480:56934","dialog-leave / default / 1440",1440,900,2935164328],["480:57063","dialog-leave / only-owner / 1440",1440,900,3115788273],["480:57225","dialog-transfer / default / 1440",1440,900,2208119359],["480:57397","dialog-delete / empty / 1440",1440,900,1874117215],["480:57567","dialog-delete / typed / 1440",1440,900,1057233128],["459:18437","account-profile / default / 1440",1440,995,1815404574],["459:18788","account-security / default / 1440",1440,1137,4236136538],["459:19097","account-danger / default / 1440",1440,900,3708099275],["480:31767","home / account-menu-no-name / 1440",1440,900,184924833],["480:36618","account-profile / no-name / 1440",1440,995,3931560055],["480:36789","account-profile / saved / 1440",1440,995,811293601],["480:36958","account-profile / invalid / 1440",1440,1107,1638890286],["480:37143","account-profile / submitting / 1440",1440,995,2303112168],["480:37315","account-profile / system-admin / 1440",1440,995,2531636470],["480:48147","account-security / changed / 1440",1440,1137,875076285],["480:48365","account-security / wrong-password / 1440",1440,1241,4220648606],["480:48587","account-security / mismatch / 1440",1440,1241,2600698820],["480:48809","account-security / only-this / 1440",1440,900,43929718],["480:49027","account-security / end-session / 1440",1440,1137,1029029335],["480:49257","account-security / end-others / 1440",1440,1137,824017123],["480:49487","account-security / no-javascript / 1440",1440,1043,2428363578],["480:58003","organization-invitations / deleted-inviter / 1440",1440,900,1865386108],["480:58514","account-danger / blocked / 1440",1440,900,4262972205],["480:58645","account-danger / confirm / 1440",1440,900,2646715018],["480:58788","account-danger / confirm-orgs / 1440",1440,900,1868494752],["480:58937","account-danger / wrong-password / 1440",1440,900,296479292],["480:59081","account-danger / blocked-in-dialog / 1440",1440,900,1937228716],["480:63020","login / account-deleted / 1440",1440,900,2769998105],["480:33479","account-profile / no-photo / 1440",1440,995,2766277288],["480:33647","account-profile / with-photo / 1440",1440,995,706324345],["480:33816","account-profile / crop-photo / 1440",1440,995,6775719],["480:34025","account-profile / saving / 1440",1440,995,3070384278],["480:34236","account-profile / dialog-error / 1440",1440,995,630551698],["480:34453","account-profile / file-refused / 1440",1440,995,3384910037],["480:34621","account-profile / removed / 1440",1440,995,375954281],["480:34793","account-profile / unverified / 1440",1440,1123,3783575486],["480:34977","account-profile / no-javascript / 1440",1440,995,625219572],["480:46932","organization-general / no-logo / 1440",1440,900,3925618069],["480:47086","organization-general / with-logo / 1440",1440,900,2747928115],["480:47241","organization-general / crop-logo / 1440",1440,900,533943789],["480:47436","organization-general / saving / 1440",1440,900,1117670716],["480:47633","organization-general / dialog-error / 1440",1440,900,1757481158],["480:47836","organization-general / removed / 1440",1440,900,582886979],["480:47994","organization-general / member / 1440",1440,900,3021066135],["480:49903","organization-members / with-photos / 1440",1440,1570,2435112997],["480:50859","home / with-images / 1440",1440,900,3258960987],["480:50948","organizations-list / with-logo / 1440",1440,1046,554443700],["459:19479","command-palette / empty / 1440",1440,900,3569971663],["459:19673","command-palette / search / 1440",1440,900,3145769853],["459:19749","command-palette / organizations / 1440",1440,900,1594555444],["459:19835","command-palette / shortcuts / 1440",1440,900,1188891347],["463:21762","getting-started / organization / 1440",1440,900,458227661],["463:21835","getting-started / invitations / 1440",1440,900,2043537450],["463:21938","getting-started / invalid-email / 1440",1440,900,515970628],["463:22048","getting-started / task / 1440",1440,900,2593141713],["463:22141","shell / getting-started-1 / 1440",1440,900,2098940380],["463:22331","shell / getting-started-2 / 1440",1440,900,1199564921]];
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
