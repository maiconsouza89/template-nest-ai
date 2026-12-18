// Passo 13 (plan.md): organiza as páginas de telas por funcionalidade e fluxo (contract.md, Onde ficam os frames).
// Rodado por use_figma uma vez por página, com PAGE_ID = '22:5' (computador) e '22:6' (celular).
// Move os quadros (appendChild numa Section não muda o node id), sem recriar; refazê-lo é seguro:
// acha ou cria as Sections pelo nome e apaga só as Sections de primeiro nível que ficarem vazias.
const PAGE_ID = '22:5';
const FLOWS = {
  '22:5': [
    ['Autenticação', [
      ['Entrar', ['login / default', 'login / invalid', 'login / submitting', 'login / error', 'login / password-shown', 'login / password-changed', 'login / registered', 'login / account-deleted']],
      ['Criar conta', ['register / default', 'register / invalid', 'register / submitting', 'register / too-many-attempts', 'register / failed', 'register / email-taken']],
      ['Confirmar o email', ['verify-email / default', 'verify-email / confirming', 'verify-email / verified', 'verify-email / failed', 'verify-email / invalid-link', 'verify-email / invalid-link-signed-out']],
      ['Esqueci a senha', ['forgot-password / default', 'forgot-password / invalid', 'forgot-password / submitting', 'forgot-password / sent']],
      ['Redefinir a senha', ['reset-password / default', 'reset-password / invalid', 'reset-password / submitting', 'reset-password / invalid-link']],
    ]],
    ['Convites', [
      ['Cadastro a convite', ['register-invitation / default']],
      ['Aceitar convite', ['accept-invitation / default', 'accept-invitation / signed-out', 'accept-invitation / other-account', 'accept-invitation / invalid']],
    ]],
    ['Shell', [
      ['Início', ['home / default', 'home / loading', 'home / no-name']],
      ['Menu lateral', ['home / collapse-sidebar', 'home / collapsed', 'home / with-images']],
      ['Menu da conta e tema', ['home / account-menu', 'home / account-menu-no-name', 'home / theme-menu']],
      ['Seletor de organização', ['home / organization-menu', 'home / no-organization']],
      ['Página não encontrada e erro', ['not-found / default', 'error / default']],
    ]],
    ['Tarefas', [
      ['Lista', ['tasks / with-data', 'tasks / loading', 'tasks / search', 'tasks / no-results', 'tasks / sort-menu', 'tasks / loading-more', 'tasks / deleted-author', 'tasks / first-use', 'tasks / first-use-member']],
      ['Criar tarefa', ['task-new / default', 'task-new / assignee-open', 'task-new / date-picker-open', 'task-new / invalid', 'task-new / submitting', 'task-new / failed', 'task-new / no-javascript', 'tasks / toast']],
      ['Ver tarefa', ['task-detail / default', 'task-detail / no-description', 'task-detail / overdue', 'task-detail / long-title', 'task-detail / narrow', 'task-detail / not-found']],
      ['Editar tarefa', ['task-detail / edit', 'task-detail / edit-invalid', 'task-detail / saved']],
      ['Excluir tarefa', ['task-detail / delete-dialog']],
    ]],
    ['Organizações', [
      ['Lista', ['organizations-list / default', 'organizations-list / loading', 'organizations-list / empty', 'organizations-list / failed', 'organizations-list / with-logo', 'organizations-list / deleted']],
      ['Criar organização', ['new-organization / default', 'new-organization / invalid', 'new-organization / submitting', 'new-organization / failed']],
      ['Geral e logo', ['organization-general / owner', 'organization-general / member', 'organization-general / saved', 'organization-general / no-logo', 'organization-general / with-logo', 'organization-general / crop-logo', 'organization-general / saving', 'organization-general / dialog-error', 'organization-general / removed', 'organization / not-found']],
      ['Membros', ['organization-members / owner', 'organization-members / member', 'organization-members / admin', 'organization-members / with-photos', 'organization-members / row-menu', 'organization-members / search-empty', 'organization-members / loading-more', 'organization-members / no-javascript', 'dialog-change-role / default', 'dialog-change-role / step-down', 'dialog-remove-member / default']],
      ['Convites da organização', ['organization-invitations / owner', 'organization-invitations / empty', 'organization-invitations / deleted-inviter', 'dialog-invite / default', 'dialog-invite / error', 'dialog-cancel-invitation / default']],
      ['Zona de perigo', ['organization-danger / owner', 'organization-danger / member', 'organization-danger / no-eligible', 'dialog-leave / default', 'dialog-leave / only-owner', 'dialog-transfer / default', 'dialog-delete / empty', 'dialog-delete / typed']],
    ]],
    ['Conta', [
      ['Perfil e foto', ['account-profile / default', 'account-profile / no-name', 'account-profile / saved', 'account-profile / invalid', 'account-profile / submitting', 'account-profile / system-admin', 'account-profile / unverified', 'account-profile / no-photo', 'account-profile / with-photo', 'account-profile / crop-photo', 'account-profile / saving', 'account-profile / dialog-error', 'account-profile / file-refused', 'account-profile / removed', 'account-profile / no-javascript']],
      ['Segurança', ['account-security / default', 'account-security / changed', 'account-security / wrong-password', 'account-security / mismatch', 'account-security / only-this', 'account-security / end-session', 'account-security / end-others', 'account-security / no-javascript']],
      ['Zona de perigo', ['account-danger / default', 'account-danger / blocked', 'account-danger / confirm', 'account-danger / confirm-orgs', 'account-danger / wrong-password', 'account-danger / blocked-in-dialog']],
    ]],
    ['Paleta de comandos', [
      ['Paleta', ['command-palette / empty', 'command-palette / search', 'command-palette / organizations']],
      ['Atalhos', ['command-palette / shortcuts']],
    ]],
    ['Primeiros passos', [
      ['Etapas', ['getting-started / organization', 'getting-started / invitations', 'getting-started / invalid-email', 'getting-started / task']],
      ['Cartão no menu lateral', ['shell / getting-started-1', 'shell / getting-started-2']],
    ]],
  ],
  '22:6': [
    ['Autenticação', [
      ['Entrar', ['login / default', 'login / invalid', 'login / submitting', 'login / error', 'login / password-changed', 'login / registered']],
      ['Criar conta', ['register / default', 'register / invalid', 'register / submitting', 'register / too-many-attempts', 'register / failed', 'register / email-taken']],
      ['Confirmar o email', ['verify-email / default', 'verify-email / confirming', 'verify-email / verified', 'verify-email / failed', 'verify-email / invalid-link', 'verify-email / invalid-link-signed-out']],
      ['Esqueci a senha', ['forgot-password / default', 'forgot-password / invalid', 'forgot-password / submitting', 'forgot-password / sent']],
      ['Redefinir a senha', ['reset-password / default', 'reset-password / invalid', 'reset-password / submitting', 'reset-password / invalid-link']],
    ]],
    ['Convites', [
      ['Cadastro a convite', ['register-invitation / default']],
      ['Aceitar convite', ['accept-invitation / default', 'accept-invitation / signed-out', 'accept-invitation / other-account', 'accept-invitation / invalid']],
    ]],
    ['Shell', [
      ['Início', ['home / default', 'home / loading']],
      ['Menu lateral', ['home / menu-open']],
      ['Menu da conta e tema', ['home / account-menu']],
      ['Página não encontrada e erro', ['not-found / default', 'error / default']],
    ]],
    ['Tarefas', [
      ['Lista', ['tasks / with-data', 'tasks / first-use']],
      ['Criar tarefa', ['task-new / default', 'task-new / date-picker-open']],
      ['Ver tarefa', ['task-detail / default']],
      ['Editar tarefa', ['task-detail / edit']],
      ['Excluir tarefa', ['task-detail / delete-dialog']],
    ]],
    ['Organizações', [
      ['Lista', ['organizations-list / default']],
      ['Criar organização', ['new-organization / default']],
      ['Geral e logo', ['organization-general / owner', 'organization-general / with-logo', 'organization-general / crop-logo']],
      ['Membros', ['organization-members / owner']],
      ['Convites da organização', ['organization-invitations / owner']],
      ['Zona de perigo', ['organization-danger / owner', 'dialog-transfer / default', 'dialog-delete / typed']],
    ]],
    ['Conta', [
      ['Perfil e foto', ['account-profile / default', 'account-profile / with-photo', 'account-profile / crop-photo']],
      ['Segurança', ['account-security / default']],
      ['Zona de perigo', ['account-danger / default', 'account-danger / confirm-orgs']],
    ]],
    ['Primeiros passos', [
      ['Etapas', ['getting-started / invitations']],
      ['Cartão no menu lateral', ['shell / menu-open']],
    ]],
  ],
};
const isDesktop = PAGE_ID === '22:5';
const GAP = 160;            // entre quadros de um fluxo
const PAD = 120;            // respiro da Section de fluxo
const PAD_TOP = 160;        // com espaço para o nome da Section
const FEAT_PAD = 160, FEAT_TOP = 240, FLOW_GAP = 120, FEAT_GAP = 240;
const ORIGIN_X = isDesktop ? 1016 : 0;

const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const vCard = await figma.variables.getVariableByIdAsync('VariableID:24:5');   // Section da funcionalidade
const vMuted = await figma.variables.getVariableByIdAsync('VariableID:24:13'); // Section do fluxo
const paint = (v) => figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', v);

// todos os quadros das Sections, em qualquer profundidade
const frames = page.findAll(n => n.type === 'FRAME' && n.parent && n.parent.type === 'SECTION');
const byName = new Map();
for (const f of frames) {
  const base = f.name.split(' / ').slice(0, 2).join(' / ');
  if (byName.has(base)) throw new Error('nome repetido: ' + base);
  byName.set(base, f);
}
const listed = FLOWS[PAGE_ID].flatMap(([, flows]) => flows.flatMap(([, names]) => names));
const missing = listed.filter(n => !byName.has(n));
const unlisted = [...byName.keys()].filter(n => !listed.includes(n));
if (missing.length || unlisted.length || new Set(listed).size !== listed.length) throw new Error(JSON.stringify({ missing, unlisted }));

const featureNames = FLOWS[PAGE_ID].map(([f]) => f);
const findSection = (parent, name) => parent.children.find(n => n.type === 'SECTION' && n.name === name);
let y = 0;
const result = [];
for (const [feature, flows] of FLOWS[PAGE_ID]) {
  let feat = findSection(page, feature);
  if (!feat) { feat = figma.createSection(); feat.name = feature; page.appendChild(feat); }
  feat.fills = [paint(vCard)];
  let fy = FEAT_TOP, featW = 0;
  for (const [flow, names] of flows) {
    let sec = findSection(feat, flow);
    if (!sec) { sec = figma.createSection(); sec.name = flow; feat.appendChild(sec); }
    sec.fills = [paint(vMuted)];
    let x = PAD, rowH = 0;
    for (const name of names) {
      const f = byName.get(name);
      if (f.parent.id !== sec.id) sec.appendChild(f);
      f.x = x; f.y = PAD_TOP;
      x += f.width + GAP; rowH = Math.max(rowH, f.height);
    }
    const w = x - GAP + PAD, h = PAD_TOP + rowH + PAD;
    sec.resizeWithoutConstraints(w, h);
    sec.x = FEAT_PAD; sec.y = fy;
    fy += h + FLOW_GAP; featW = Math.max(featW, w);
    result.push([feature, flow, sec.id, names.length]);
  }
  feat.resizeWithoutConstraints(featW + 2 * FEAT_PAD, fy - FLOW_GAP + FEAT_PAD);
  feat.x = ORIGIN_X; feat.y = y;
  y += feat.height + FEAT_GAP;
}
// as Sections de assunto de antes, vazias, saem
const removed = [];
for (const s of page.children.filter(n => n.type === 'SECTION' && !featureNames.includes(n.name))) {
  if (s.children.length === 0) { removed.push([s.id, s.name]); s.remove(); }
}
const leftover = page.children.filter(n => n.type === 'SECTION' && !featureNames.includes(n.name)).map(n => [n.id, n.name, n.children.length]);
return { page: page.name, flows: result, removed, leftover, features: page.children.filter(n => n.type === 'SECTION').map(n => [n.id, n.name, Math.round(n.x), Math.round(n.y), Math.round(n.width), Math.round(n.height)]) };
