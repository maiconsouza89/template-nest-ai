// Conferência do passo 13 (plan.md, "Ao fim"), só leitura. Escrita pelo verificador de fluxos.
// Roda por use_figma uma vez por página de telas, com PAGE_ID = '22:5' (computador) ou '22:6' (celular).
// A lista id → nome sai como contagem e hash FNV-1a das linhas "id\tnome" ordenadas; compare.py calcula o mesmo
// hash sobre round-02/desktop.tsv e mobile.tsv (a leitura do verificador da rodada 02).
const PAGE_ID = '22:5'; // '22:6' na rodada do celular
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
const R = (v) => Math.round(v * 10) / 10;
const bb = (n) => n.absoluteBoundingBox;
const inter = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
const inside = (a, o) => a.x >= o.x - 0.5 && a.y >= o.y - 0.5 && a.x + a.width <= o.x + o.width + 0.5 && a.y + a.height <= o.y + o.height + 0.5;
const isVisible = (n, root) => { for (let p = n; p && p !== root.parent; p = p.parent) if (p.visible === false) return false; return true; };
const compName = async (i) => { const mc = await i.getMainComponentAsync(); if (!mc) return null; return mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent.name : mc.name; };

// 1. Estrutura: funcionalidade > fluxo > quadro
const problems = [];
const frames = []; // {f, feature, flow}
const flowsSeen = [];
const top = page.children.map(c => [c.id, c.type, c.name]);
for (const s of page.children) {
  if (s.type !== 'SECTION') { if (!(PAGE_ID === '22:5' && s.name === 'Conventions')) problems.push(['top-level não-seção', s.id, s.type, s.name]); continue; }
  if (!FEATURES[s.name]) { problems.push(['seção de 1º nível fora da lista', s.id, s.name]); continue; }
  if (!s.children.length) problems.push(['funcionalidade vazia', s.id, s.name]);
  for (const fl of s.children) {
    if (fl.type !== 'SECTION') { problems.push(['nó fora de seção de fluxo', fl.id, fl.type, fl.name, s.name]); continue; }
    if (!FEATURES[s.name].includes(fl.name)) problems.push(['fluxo fora da lista da funcionalidade', fl.id, fl.name, s.name]);
    if (!inside(bb(fl), bb(s))) problems.push(['fluxo sai da funcionalidade', fl.id, fl.name]);
    const kids = fl.children;
    if (!kids.length) problems.push(['fluxo vazio', fl.id, s.name + ' > ' + fl.name]);
    const row = [];
    for (const f of kids) {
      if (f.type !== 'FRAME') { problems.push(['nó não-quadro no fluxo', f.id, f.type, f.name, s.name + ' > ' + fl.name]); continue; }
      if (!inside(bb(f), bb(fl))) problems.push(['quadro sai da seção de fluxo', f.id, f.name]);
      frames.push({ f, feature: s.name, flow: fl.name });
      row.push(f);
    }
    const ys = [...new Set(row.map(f => R(bb(f).y)))];
    const byX = [...row].sort((a, b) => bb(a).x - bb(b).x);
    flowsSeen.push({ feature: s.name, flow: fl.name, id: fl.id, n: row.length, sameY: ys.length <= 1,
      order: byX.map(f => f.name.split(' / ')[1]), first: byX[0] ? byX[0].name : null });
  }
  // fluxos da mesma funcionalidade não se sobrepõem
  const fl = s.children.filter(c => c.type === 'SECTION');
  for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) if (inter(bb(fl[i]), bb(fl[j]))) problems.push(['fluxos sobrepostos', fl[i].id, fl[j].id]);
}
const tops = page.children;
for (let i = 0; i < tops.length; i++) for (let j = i + 1; j < tops.length; j++) if (inter(bb(tops[i]), bb(tops[j]))) problems.push(['nós de 1º nível sobrepostos', tops[i].id, tops[j].id]);
// nenhum quadro se sobrepõe a outro (na página toda)
const overlaps = [];
for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++) if (inter(bb(frames[i].f), bb(frames[j].f))) overlaps.push([frames[i].f.id, frames[j].f.id]);
// seções antigas ou 'Layout moderno' em qualquer nível
const oldSections = page.findAllWithCriteria({ types: ['SECTION'] }).filter(s => /Layout moderno| · /.test(s.name)).map(s => [s.id, s.name]);

// 2. Nomes e ids contra a base (round-02)
const lines = frames.map(x => x.f.id + '\t' + x.f.name).sort();
let h = 0x811c9dc5; const joined = lines.join('\n');
for (let k = 0; k < joined.length; k++) { h ^= joined.charCodeAt(k); h = Math.imul(h, 0x01000193) >>> 0; }
const idNameHash = h.toString(16);
const nameCount = {}; for (const x of frames) nameCount[x.f.name] = (nameCount[x.f.name] || 0) + 1;
const dupNames = Object.entries(nameCount).filter(([, c]) => c > 1);
// quadros soltos em qualquer outro lugar (por exemplo, dentro de um quadro)
const allTopFrames = page.findAll(n => n.type === 'FRAME' && n.parent && n.parent.type === 'SECTION').length;

// 3. Passos 11 e 12: desanexados, texto fora do quadro, molde, campos de 44px com AuthSplit, controles de 44px no celular
const FIELD = new Set(['Input', 'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup']);
const CONTROL = new Set(['Button', 'SidebarMenuButton', 'Input', 'PasswordInput', 'SelectTrigger', 'Textarea', 'InputGroup', 'StatusChip',
  'TaskListItem', 'TabsTrigger', 'DropdownMenuItem', 'CommandItem', 'OrganizationSwitcher', 'UserMenu', 'Checkbox', 'Switch', 'SelectItem']);
let detached = 0; const textOut = []; const molds = {}; const fieldFails = []; const controlFails = [];
for (const { f } of frames) {
  for (const n of f.findAll(() => true)) if ('detachedInfo' in n && n.detachedInfo) detached++;
  const fb = bb(f);
  for (const t of f.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!isVisible(t, f)) continue; const b = bb(t); if (!b) continue;
    if (!inside(b, fb)) textOut.push([f.id, t.id, t.characters.slice(0, 30)]);
  }
  const insts = f.findAllWithCriteria({ types: ['INSTANCE'] });
  const meta = []; for (const i of insts) meta.push({ i, c: await compName(i) });
  const cmap = new Map(meta.map(m => [m.i.id, m.c]));
  const topMold = meta.filter(m => ['ShellFrame', 'AuthSplit', 'SidebarInset', 'Topbar'].includes(m.c)).map(m => m.c);
  molds[f.id] = [...new Set(topMold)].join('+') || '-';
  const hasAuth = topMold.includes('AuthSplit');
  for (const { i, c } of meta) {
    if (!isVisible(i, f)) continue;
    let innerField = false; for (let p = i.parent; p && p !== f; p = p.parent) if (p.type === 'INSTANCE' && FIELD.has(cmap.get(p.id))) innerField = true;
    if (hasAuth && FIELD.has(c) && !innerField && i.height < 44 - 0.01) fieldFails.push([f.name, i.id, c, R(i.height)]);
    if (PAGE_ID === '22:6' && !hasAuth && !/^(not-found|error) /.test(f.name) && CONTROL.has(c) && !innerField && i.height < 44 - 0.01) controlFails.push([f.name, i.id, c, R(i.height)]);
  }
}

// 4. Trilha dos primeiros passos
const trails = [];
for (const { f } of frames.filter(x => x.f.name.startsWith('getting-started / '))) {
  const fb = bb(f);
  const ts = [];
  for (const i of f.findAllWithCriteria({ types: ['INSTANCE'] })) if ((await compName(i)) === 'GettingStartedSteps') ts.push(i);
  const res = { frame: f.name, id: f.id, trails: ts.length };
  if (ts.length) {
    const t = ts[0]; const tb = bb(t);
    const mc = await t.getMainComponentAsync();
    res.variant = mc.name; res.componentSet = mc.parent.id; res.layoutMode = mc.layoutMode;
    const steps = [];
    for (const s of t.children) if (s.type === 'INSTANCE' && s.visible !== false) {
      const smc = await s.getMainComponentAsync();
      const lab = s.findAllWithCriteria({ types: ['TEXT'] }).filter(x => isVisible(x, f));
      const marker = s.findOne(n => n.name === 'marker');
      const mb = marker ? bb(marker) : bb(s);
      steps.push({ state: smc.name, markerY: R(mb.y - fb.y), markerX: R(mb.x - fb.x), labels: lab.map(x => x.characters) });
    }
    res.steps = steps;
    res.sameY = new Set(steps.map(s => s.markerY)).size === 1;
    res.xInc = steps.every((s, k) => k === 0 || s.markerX > steps[k - 1].markerX);
    res.trailBox = [R(tb.x - fb.x), R(tb.y - fb.y), R(tb.width), R(tb.height)];
    res.inFrame = inside(tb, fb);
    // o formulário: os irmãos da trilha (título, campos, botões) que ficam abaixo dela
    // Na execução registrada em output.md o filtro era `c !== t`, que não exclui a trilha (wrappers diferentes); aboveForm e
    // overlapSiblings daquela execução saíram falsos por isso, e compare.py recalcula os dois a partir de siblings.
    const sibs = t.parent.children.filter(c => c.id !== t.id && c.visible !== false);
    res.siblings = sibs.map(c => [c.name, R(bb(c).y - fb.y), R(bb(c).x - fb.x), R(bb(c).width)]);
    res.aboveForm = sibs.every(c => bb(c).y >= tb.y + tb.height - 0.5);
    res.overlapSiblings = sibs.filter(c => inter(bb(c), tb)).map(c => c.name);
    const formBox = sibs.length ? sibs.reduce((a, c) => { const b = bb(c); return { x: Math.min(a.x, b.x), r: Math.max(a.r, b.x + b.width) }; }, { x: 1e9, r: -1e9 }) : null;
    res.centerTrail = R(tb.x + tb.width / 2 - fb.x); res.centerForm = formBox ? R((formBox.x + formBox.r) / 2 - fb.x) : null;
  }
  res.texts = f.findAllWithCriteria({ types: ['TEXT'] }).filter(x => isVisible(x, f)).map(x => x.characters);
  trails.push(res);
}

return {
  page: page.name, top, problems, overlaps, oldSections,
  counts: { frames: frames.length, framesInSections: allTopFrames }, idNameHash, dupNames,
  detached, textOut, fieldFails, controlFails,
  moldCounts: Object.values(molds).reduce((a, m) => { a[m] = (a[m] || 0) + 1; return a; }, {}),
  noMold: Object.entries(molds).filter(([, m]) => m === '-').map(([id]) => id),
  flows: flowsSeen,
  trails,
};
