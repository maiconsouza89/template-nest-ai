// Exercises a scenario of the spec against a running web (3902) and fake API (4902),
// outside the Playwright test runner. Usage: node exercise.mjs CA-NN
import { createRequire } from 'node:module';
const require = createRequire('/home/ubuntu/projects/pessoal/template-nest-ai/apps/web/package.json');
const { chromium } = require('@playwright/test');

const WEB = process.env.WEB ?? 'http://localhost:3902';
const API = process.env.API ?? 'http://127.0.0.1:4902';
const ACME = '0198c0de-0000-7000-8000-000000000010';
const ANA = 'ana@example.com', BIA = 'bia@example.com', CAIO = 'caio@example.com', CARLA = 'carla@example.com';
const PW = { [ANA]: 'senha-da-ana-123', [BIA]: 'senha-da-bia-123' };
const TIMEOUT = 15000;

let failures = 0;
const log = (...a) => console.log(...a);
function check(label, ok, observed) {
  log(`${ok ? 'OK  ' : 'FAIL'} ${label}${observed !== undefined ? `  [observado: ${JSON.stringify(observed)}]` : ''}`);
  if (!ok) failures += 1;
}
async function ctl(path, method, body) {
  const r = await fetch(API + path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${await r.text()}`);
  return r.json().catch(() => ({}));
}
async function apiAs(email, path) {
  const login = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', body: JSON.stringify({ email, password: PW[email] }) });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  return (await fetch(API + path, { headers: { cookie } })).json();
}
const members = async (org) => (await apiAs(ANA, `/api/v1/organizations/${org}/members?limit=100`)).items;
const invitations = async (org) => (await apiAs(ANA, `/api/v1/organizations/${org}/invitations?limit=100`)).items;
const createOrg = async (name, ms) => (await ctl('/__organizations', 'POST', { name, members: ms })).id;

const visible = (page, text) => page.getByText(text, { exact: true }).filter({ visible: true });
const vis = (loc) => loc.filter({ visible: true });
async function seen(loc) { try { await loc.first().waitFor({ state: 'visible', timeout: TIMEOUT }); return true; } catch { return false; } }
async function count(loc) { return loc.count(); }
async function login(page, email) {
  await page.goto(WEB + '/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(PW[email]);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL(/\/account/, { timeout: TIMEOUT });
}
const main = (page) => page.getByRole('main');
const section = (page, name) => vis(page.getByRole('region', { name }));
const row = (page, sectionName, text) => section(page, sectionName).getByRole('listitem').filter({ hasText: text });
async function rowText(page, sectionName, text) { const r = row(page, sectionName, text); return (await r.count()) ? (await r.first().innerText()).replace(/\s+/g, ' ') : null; }
async function alerts(page) { return (await vis(main(page).locator('[role=alert],[role=status]')).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')); }

const scenarios = {
  async 'CA-01'(page) {
    await login(page, ANA);
    await page.goto(WEB + '/');
    const link = page.getByRole('banner').getByRole('link', { name: 'Organizações' });
    const href = await link.getAttribute('href');
    check('cabeçalho tem o link "Organizações" para /organizations', href === '/organizations', href);
    await link.click(); await page.waitForURL(/\/organizations$/);
    check('o clique leva a /organizations', new URL(page.url()).pathname === '/organizations', page.url());
  },
  async 'CA-02'(page) {
    const globex = await createOrg('Globex', [{ email: ANA, role: 'member' }]);
    await login(page, ANA);
    await page.goto(WEB + '/organizations');
    await seen(main(page).getByRole('listitem'));
    const items = (await main(page).getByRole('listitem').allInnerTexts()).map((t) => t.replace(/\s+/g, ' '));
    log('itens:', items);
    check('Acme com "proprietário"', items.some((t) => t.includes('Acme') && t.includes('proprietário')));
    check('Globex com "membro"', items.some((t) => t.includes('Globex') && t.includes('membro')));
    const a = await main(page).getByRole('link', { name: 'Acme', exact: true }).getAttribute('href');
    const g = await main(page).getByRole('link', { name: 'Globex', exact: true }).getAttribute('href');
    check('link da Acme', a === `/organizations/${ACME}`, a);
    check('link da Globex', g === `/organizations/${globex}`, g);
  },
  async 'CA-03'(page) {
    const ids = [];
    for (let i = 1; i <= 20; i++) ids.push(await createOrg(`Org ${String(i).padStart(2, '0')}`, [{ email: ANA, role: 'member' }]));
    const all = [ACME, ...ids]; // 21, in id order
    await login(page, ANA);
    await page.goto(WEB + '/organizations');
    await seen(main(page).getByRole('listitem'));
    check('lista 20', (await count(main(page).getByRole('listitem'))) === 20, await count(main(page).getByRole('listitem')));
    const next = main(page).getByRole('link', { name: 'Próxima página' });
    const href = await next.getAttribute('href');
    check('"Próxima página" leva a ?cursor=<id da 20ª>', href === `/organizations?cursor=${all[19]}`, href);
    await next.click(); await page.waitForURL(/cursor=/);
    await seen(vis(main(page).getByRole('listitem')));
    const items = await vis(main(page).getByRole('listitem')).allInnerTexts();
    check('segunda página lista só a 21ª', items.length === 1 && items[0].includes('Org 20'), items);
    check('sem "Próxima página"', (await count(vis(main(page).getByRole('link', { name: 'Próxima página' })))) === 0);
  },
  async 'CA-04'(page) {
    await page.goto(WEB + '/register');
    await page.getByLabel('Email', { exact: true }).fill(CARLA);
    await page.getByLabel('Senha', { exact: true }).fill('senha-da-carla-123');
    await page.getByLabel('Nome da organização', { exact: true }).fill('Oficina');
    await main(page).getByRole('button', { name: 'Criar conta' }).click();
    await page.waitForURL(/\/account|\/verify/, { timeout: TIMEOUT });
    await page.goto(WEB + '/organizations');
    check('mostra "Você não é membro de nenhuma organização."', await seen(visible(page, 'Você não é membro de nenhuma organização.')));
  },
  async 'CA-05'(page) {
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    const h1 = page.getByRole('heading', { level: 1 });
    await seen(h1);
    check('título "Acme"', (await h1.innerText()) === 'Acme', await h1.innerText());
    check('"Seu papel: proprietário"', await seen(visible(page, 'Seu papel: proprietário')));
  },
  async 'CA-06'(page) {
    const globex = await createOrg('Globex', [{ email: ANA, role: 'owner' }]);
    await login(page, BIA);
    const bodies = [];
    for (const id of [globex, '0198c0de-0000-7000-8000-00000000beef', 'abc']) {
      const resp = await page.goto(`${WEB}/organizations/${id}`);
      const nf = await seen(page.getByRole('heading', { level: 1, name: 'Organização não encontrada' }));
      const robots = await page.locator('meta[name=robots]').evaluateAll((ms) => ms.map((m) => m.content));
      check(`${id}: "Organização não encontrada" e meta robots noindex`, nf && robots.some((c) => c.includes('noindex')), { status: resp.status(), robots });
      bodies.push((await main(page).innerText()).replace(/\s+/g, ' '));
    }
    log('textos:', bodies);
    check('o mesmo texto nos três casos (não diz se existe)', new Set(bodies).size === 1);
  },
  async 'CA-07'(page) {
    const org = await createOrg('Acme', [{ email: ANA, role: 'owner', joinedAt: '2026-12-01T12:00:00.000Z' }, { email: BIA, role: 'member' }]);
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${org}`);
    await seen(section(page, 'Membros'));
    const a = await rowText(page, 'Membros', ANA), b = await rowText(page, 'Membros', BIA);
    log('linhas:', a, '|', b);
    check('ana com "proprietário" e "01/12/2026"', a?.includes('proprietário') && a?.includes('01/12/2026'));
    check('bia com "membro"', b?.includes('membro'));
  },
  async 'CA-08'(page) {
    const org = await createOrg('Acme', [{ email: ANA, role: 'owner' }, ...Array.from({ length: 20 }, (_, i) => ({ email: `m${String(i).padStart(2, '0')}@example.com`, role: 'member' }))]);
    const ms = await members(org);
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${org}`);
    await seen(section(page, 'Membros'));
    const rows = section(page, 'Membros').getByRole('listitem');
    check('lista 20 membros', (await rows.count()) === 20, await rows.count());
    const more = vis(page.getByRole('link', { name: 'Mais membros' }));
    const href = await more.getAttribute('href');
    check('"Mais membros" leva a ?membersCursor=<userId do 20º>', href === `/organizations/${org}?membersCursor=${ms[19].userId}`, href);
    await more.click(); await page.waitForURL(/membersCursor=/);
    await page.waitForTimeout(500);
    const texts = await vis(section(page, 'Membros').getByRole('listitem')).allInnerTexts();
    check('a página seguinte lista só o 21º', texts.length === 1 && texts[0].includes(ms[20].email), texts);
  },
  async 'CA-09'(page) {
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    const name = vis(page.getByLabel('Nome', { exact: true }));
    await name.fill('Acme Brasil');
    await page.getByRole('button', { name: 'Salvar nome' }).click();
    check('alerta "Nome da organização alterado"', await seen(visible(page, 'Nome da organização alterado')));
    const h1 = await page.getByRole('heading', { level: 1 }).innerText();
    check('título "Acme Brasil"', h1 === 'Acme Brasil', h1);
  },
  async 'CA-10'(page) {
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await vis(page.getByLabel('Nome', { exact: true })).fill('');
    await page.getByRole('button', { name: 'Salvar nome' }).click();
    check('campo Nome mostra "Informe o nome da organização"', await seen(vis(page.locator('[data-slot="field-error"]').filter({ hasText: 'Informe o nome da organização' }))));
    const org = await apiAs(ANA, `/api/v1/organizations/${ACME}`);
    check('a organização continua "Acme" na API', org.name === 'Acme', org.name);
  },
  async 'CA-11'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: BIA, role: 'member' });
    await ctl('/__invitations', 'POST', { email: CARLA });
    await login(page, BIA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Membros'));
    check('nome', (await page.getByRole('heading', { level: 1 }).innerText()) === 'Acme');
    check('membros', (await section(page, 'Membros').getByRole('listitem').count()) === 2);
    check('"Sair da organização"', await seen(vis(main(page).getByRole('link', { name: 'Sair da organização' }))));
    check('sem formulário de nome', (await vis(page.getByLabel('Nome', { exact: true })).count()) === 0);
    check('sem convite', (await vis(page.getByRole('button', { name: 'Convidar' })).count()) === 0);
    check('sem "Convites pendentes"', (await vis(page.getByText('Convites pendentes')).count()) === 0);
    check('sem mudança de papel', (await vis(page.getByRole('button', { name: 'Mudar papel' })).count()) === 0 && (await vis(page.getByRole('combobox')).count()) === 0);
    check('sem "Remover"', (await vis(main(page).getByRole('link', { name: 'Remover' })).count()) === 0);
  },
  async 'CA-12'(page) {
    const org = await createOrg('Acme', [{ email: ANA, role: 'owner' }, { email: BIA, role: 'admin' }, { email: CAIO, role: 'member' }]);
    await login(page, BIA);
    await page.goto(`${WEB}/organizations/${org}`);
    await seen(section(page, 'Membros'));
    for (const e of [ANA, BIA, CAIO]) {
      const n = await row(page, 'Membros', e).getByRole('link', { name: 'Remover' }).count();
      check(`"Remover" na linha de ${e}: ${n}`, n === (e === CAIO ? 1 : 0));
    }
    check('nenhuma mudança de papel', (await vis(page.getByRole('button', { name: 'Mudar papel' })).count()) === 0);
    await seen(section(page, 'Convites pendentes'));
    const opts = await section(page, 'Convites pendentes').getByLabel('Papel', { exact: true }).locator('option').allInnerTexts();
    check('convite oferece só "membro"', JSON.stringify(opts) === '["membro"]', opts);
  },
  async 'CA-13'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: BIA, role: 'member' });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Membros'));
    await row(page, 'Membros', BIA).getByRole('combobox').selectOption({ label: 'administrador' });
    await row(page, 'Membros', BIA).getByRole('button', { name: 'Mudar papel' }).click();
    check('alerta "Papel de bia@example.com alterado"', await seen(visible(page, `Papel de ${BIA} alterado`)));
    const t = await rowText(page, 'Membros', BIA);
    check('linha de bia mostra "administrador"', t?.includes('administrador'), t);
  },
  async 'CA-14'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: CAIO, role: 'owner' });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Membros'));
    await row(page, 'Membros', ANA).getByRole('combobox').selectOption({ label: 'membro' });
    await row(page, 'Membros', ANA).getByRole('button', { name: 'Mudar papel' }).click();
    check('confirmação "Deixar de ser proprietário da Acme?"', await seen(visible(page, 'Deixar de ser proprietário da Acme?')));
    log('URL da confirmação:', page.url());
    await row(page, 'Membros', ANA).getByRole('button', { name: 'Deixar de ser proprietário' }).click();
    await seen(visible(page, `Papel de ${ANA} alterado`));
    await page.waitForTimeout(500);
    const t = await rowText(page, 'Membros', ANA);
    check('linha de ana mostra "membro"', t?.includes('membro') && !t.includes('proprietário'), t);
    check('sem mudança de papel', (await vis(page.getByRole('button', { name: 'Mudar papel' })).count()) === 0);
    check('sem formulário de convite', (await vis(page.getByRole('button', { name: 'Convidar' })).count()) === 0);
  },
  async 'CA-15'(page) {
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Membros'));
    await row(page, 'Membros', ANA).getByRole('combobox').selectOption({ label: 'administrador' });
    await row(page, 'Membros', ANA).getByRole('button', { name: 'Mudar papel' }).click();
    await seen(visible(page, 'Deixar de ser proprietário da Acme?'));
    await row(page, 'Membros', ANA).getByRole('button', { name: 'Deixar de ser proprietário' }).click();
    check('alerta de último proprietário', await seen(vis(main(page).getByRole('alert')).filter({ hasText: 'A organização precisa de outro proprietário. Promova outro membro antes.' })));
    log('alertas:', await alerts(page));
    const t = await rowText(page, 'Membros', ANA);
    check('linha de ana continua "proprietário"', t?.includes('proprietário'), t);
  },
  async 'CA-16'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: BIA, role: 'member' });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Membros'));
    await row(page, 'Membros', BIA).getByRole('link', { name: 'Remover' }).click();
    check('mostra "Remover bia@example.com da Acme?"', await seen(visible(page, `Remover ${BIA} da Acme?`)));
    log('URL:', page.url());
    check('botão "Remover"', await seen(row(page, 'Membros', BIA).getByRole('button', { name: 'Remover' })));
    check('"Voltar"', await seen(row(page, 'Membros', BIA).getByRole('link', { name: 'Voltar' })));
    check('bia continua na lista', (await members(ACME)).some((m) => m.email === BIA) && (await row(page, 'Membros', BIA).count()) === 1);
  },
  async 'CA-17'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: BIA, role: 'member' });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Membros'));
    await row(page, 'Membros', BIA).getByRole('link', { name: 'Remover' }).click();
    await seen(visible(page, `Remover ${BIA} da Acme?`));
    await row(page, 'Membros', BIA).getByRole('button', { name: 'Remover' }).click();
    check('alerta "bia@example.com foi removido da organização"', await seen(visible(page, `${BIA} foi removido da organização`)));
    log('URL:', page.url());
    check('bia fora da lista', (await row(page, 'Membros', BIA).count()) === 0 && !(await members(ACME)).some((m) => m.email === BIA));
  },
  async 'CA-18'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: BIA, role: 'member' });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Membros'));
    await row(page, 'Membros', BIA).getByRole('link', { name: 'Remover' }).click();
    await seen(visible(page, `Remover ${BIA} da Acme?`));
    await row(page, 'Membros', BIA).getByRole('link', { name: 'Voltar' }).click();
    await page.waitForURL(`${WEB}/organizations/${ACME}`);
    await page.waitForTimeout(500);
    check('volta a /organizations/<id da Acme>', page.url() === `${WEB}/organizations/${ACME}`, page.url());
    check('sem alerta', (await alerts(page)).length === 0, await alerts(page));
    check('bia continua', (await row(page, 'Membros', BIA).count()) === 1 && (await members(ACME)).some((m) => m.email === BIA));
  },
  async 'CA-19'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: BIA, role: 'member' });
    await login(page, BIA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await vis(main(page).getByRole('link', { name: 'Sair da organização' })).click();
    check('confirmação "Sair da Acme?"', await seen(visible(page, 'Sair da Acme?')));
    await vis(main(page).getByRole('button', { name: 'Sair', exact: true })).click();
    await page.waitForURL(/\/organizations\?/);
    check('está em /organizations', new URL(page.url()).pathname === '/organizations', page.url());
    check('alerta "Você saiu da Acme"', await seen(visible(page, 'Você saiu da Acme')));
    check('Acme fora da lista', (await vis(main(page).getByRole('link', { name: 'Acme' })).count()) === 0);
  },
  async 'CA-20'(page) {
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await vis(main(page).getByRole('link', { name: 'Sair da organização' })).click();
    await seen(visible(page, 'Sair da Acme?'));
    await vis(main(page).getByRole('button', { name: 'Sair', exact: true })).click();
    check('alerta de último proprietário', await seen(vis(main(page).getByRole('alert')).filter({ hasText: 'A organização precisa de outro proprietário. Promova outro membro antes.' })));
    check('continua na Acme', new URL(page.url()).pathname === `/organizations/${ACME}`, page.url());
    check('como proprietária', await seen(visible(page, 'Seu papel: proprietário')));
  },
  async 'CA-21'(page) {
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Convites pendentes'));
    await vis(page.getByLabel('Email', { exact: true })).fill(CARLA);
    await section(page, 'Convites pendentes').getByLabel('Papel', { exact: true }).selectOption({ label: 'administrador' });
    await section(page, 'Convites pendentes').getByRole('button', { name: 'Convidar' }).click();
    check('alerta "Convite enviado para carla@example.com"', await seen(visible(page, `Convite enviado para ${CARLA}`)));
    await page.waitForTimeout(500);
    const t = await rowText(page, 'Convites pendentes', CARLA);
    check('convites pendentes lista carla com "administrador"', t?.includes('administrador'), t);
  },
  async 'CA-22'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: BIA, role: 'member' });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Convites pendentes'));
    await vis(page.getByLabel('Email', { exact: true })).fill(BIA);
    await section(page, 'Convites pendentes').getByRole('button', { name: 'Convidar' }).click();
    check('campo Email: "Este email já é de um membro da organização"', await seen(vis(page.locator('[data-slot="field-error"]').filter({ hasText: 'Este email já é de um membro da organização' }))));
    check('nenhum convite', (await invitations(ACME)).length === 0 && (await seen(visible(page, 'Nenhum convite pendente.'))));
  },
  async 'CA-23'(page) {
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Convites pendentes'));
    await ctl('/__invitations/fail-next', 'POST');
    await vis(page.getByLabel('Email', { exact: true })).fill(CARLA);
    await section(page, 'Convites pendentes').getByRole('button', { name: 'Convidar' }).click();
    check('alerta "Não foi possível enviar o convite. Tente de novo."', await seen(vis(page.getByText('Não foi possível enviar o convite. Tente de novo.'))));
    const v = await vis(page.getByLabel('Email', { exact: true })).inputValue();
    check('email continua preenchido', v === CARLA, v);
    log('textos com "detail" em inglês na página?', /delivery|failed/i.test(await main(page).innerText()));
  },
  async 'CA-24'(page) {
    await ctl('/__invitations', 'POST', { email: CARLA, role: 'member', expiresAt: '2026-12-15T12:00:00.000Z' });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Convites pendentes'));
    const t = await rowText(page, 'Convites pendentes', CARLA);
    check('carla com "membro" e "vence em 15/12/2026"', t?.includes('membro') && t?.includes('vence em 15/12/2026'), t);
  },
  async 'CA-25'(page) {
    for (let i = 1; i <= 21; i++) await ctl('/__invitations', 'POST', { email: `c${String(i).padStart(2, '0')}@example.com` });
    const inv = await invitations(ACME);
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Convites pendentes'));
    const list = section(page, 'Convites pendentes').getByRole('list', { name: 'Convites' }).getByRole('listitem');
    check('lista 20 convites', (await list.count()) === 20, await list.count());
    const more = vis(page.getByRole('link', { name: 'Mais convites' }));
    const href = await more.getAttribute('href');
    check('"Mais convites" leva a ?invitationsCursor=<id do 20º>', href === `/organizations/${ACME}?invitationsCursor=${inv[19].id}`, href);
    await more.click(); await page.waitForURL(/invitationsCursor=/); await page.waitForTimeout(500);
    const texts = await vis(section(page, 'Convites pendentes').getByRole('list', { name: 'Convites' }).getByRole('listitem')).allInnerTexts();
    check('só o 21º', texts.length === 1 && texts[0].includes(inv[20].email), texts);
  },
  async 'CA-26'(page) {
    await ctl('/__invitations', 'POST', { email: CARLA });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Convites pendentes'));
    await row(page, 'Convites pendentes', CARLA).getByRole('link', { name: 'Cancelar' }).click();
    check('confirmação "Cancelar o convite para carla@example.com?"', await seen(visible(page, `Cancelar o convite para ${CARLA}?`)));
    await row(page, 'Convites pendentes', CARLA).getByRole('button', { name: 'Cancelar convite' }).click();
    check('alerta "Convite para carla@example.com cancelado"', await seen(visible(page, `Convite para ${CARLA} cancelado`)));
    await page.waitForTimeout(500);
    check('carla fora dos convites pendentes', (await row(page, 'Convites pendentes', CARLA).count()) === 0 && (await invitations(ACME)).length === 0);
  },
  async 'CA-27'(page) {
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await ctl('/__auth/unverify', 'POST', { email: ANA });
    await vis(page.getByLabel('Nome', { exact: true })).fill('Acme Brasil');
    await page.getByRole('button', { name: 'Salvar nome' }).click();
    const alert = vis(page.locator('[role=alert]')).filter({ hasText: 'Confirme seu email para mudar a organização.' });
    check('alerta "Confirme seu email para mudar a organização."', await seen(alert));
    const href = await alert.getByRole('link', { name: 'Ir para a conta' }).getAttribute('href');
    check('link "Ir para a conta" para /account', href === '/account', href);
    const org = await apiAs(ANA, `/api/v1/organizations/${ACME}`);
    check('organização continua "Acme"', org.name === 'Acme', org.name);
  },
  async 'CA-28'(page) {
    const org = await createOrg('Acme', [{ email: ANA, role: 'owner' }, { email: BIA, role: 'admin' }, { email: CAIO, role: 'member' }]);
    await login(page, BIA);
    await page.goto(`${WEB}/organizations/${org}`);
    await seen(section(page, 'Membros'));
    await row(page, 'Membros', CAIO).getByRole('link', { name: 'Remover' }).click();
    await seen(visible(page, `Remover ${CAIO} da Acme?`));
    await ctl(`/__organizations/${org}/members`, 'PATCH', { email: BIA, role: 'member' });
    await row(page, 'Membros', CAIO).getByRole('button', { name: 'Remover' }).click();
    check('alerta "Você não tem mais permissão para isso."', await seen(vis(page.getByText('Você não tem mais permissão para isso.'))));
    check('mostra como membro', await seen(visible(page, 'Seu papel: membro')));
    check('sem "Remover"', (await vis(main(page).getByRole('link', { name: 'Remover' })).count()) === 0);
    check('caio continua', (await members(org)).some((m) => m.email === CAIO));
    log('URL:', page.url());
  },
  async 'CA-29'(page) {
    await ctl(`/__organizations/${ACME}/members`, 'POST', { email: BIA, role: 'member' });
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${ACME}`);
    await seen(section(page, 'Membros'));
    await row(page, 'Membros', BIA).getByRole('link', { name: 'Remover' }).click();
    await seen(visible(page, `Remover ${BIA} da Acme?`));
    await ctl(`/__organizations/${ACME}/members`, 'DELETE', { email: BIA });
    await row(page, 'Membros', BIA).getByRole('button', { name: 'Remover' }).click();
    check('alerta "bia@example.com não está mais na organização."', await seen(vis(page.getByText(`${BIA} não está mais na organização.`))));
    await page.waitForTimeout(500);
    check('lista sem bia', (await row(page, 'Membros', BIA).count()) === 0);
  },
  async 'CA-30'(page, browser) {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const p = await ctx.newPage();
    await p.goto(WEB + '/login');
    await p.getByLabel('Email', { exact: true }).fill(ANA);
    await p.getByLabel('Senha', { exact: true }).fill(PW[ANA]);
    await p.getByRole('button', { name: 'Entrar' }).click();
    await p.waitForURL(/\/account/, { timeout: TIMEOUT });
    for (const path of ['/organizations', `/organizations/${ACME}`]) {
      await p.goto(WEB + path);
      check(`${path}: "Para ver e gerir as organizações, ligue o JavaScript do navegador."`, await seen(visible(p, 'Para ver e gerir as organizações, ligue o JavaScript do navegador.')));
    }
    await ctx.close();
  },
};

const id = process.argv[2];
if (!scenarios[id]) { console.error('cenário desconhecido', id); process.exit(2); }
await ctl('/__state', 'POST', { state: 'ok' });
await ctl('/__auth', 'DELETE');
const browser = await chromium.launch();
const page = await browser.newPage();
log(`# ${id}: web ${WEB}, API falsa ${API}, fora do Playwright Test`);
try { await scenarios[id](page, browser); } catch (e) { check('sem exceção', false, String(e).split('\n')[0]); }
await browser.close();
log(failures ? `${failures} falha(s)` : 'cenário atendido');
process.exit(failures ? 1 : 0);
