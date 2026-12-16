// Exercises the scenarios of 02-api-nome against the real API (built dist,
// PostgreSQL, Mailpit). Usage: node exercise.mjs CA-NN. Exits 1 on a mismatch.
import { execFileSync } from 'node:child_process';

const API = process.env.API ?? 'http://localhost:4952/api/v1';
const MAILPIT = process.env.MAILPIT ?? 'http://localhost:8025/api/v1';
const DB = 'verify_02_api_nome';
const run = Date.now().toString(36);
const PASSWORD = 'correct horse battery';
const mail = (who) => `${who}.${run}@example.com`;

let failed = false;
const check = (label, ok, got) => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${ok ? '' : ` -> ${JSON.stringify(got)}`}`);
  if (!ok) failed = true;
};

async function call(method, path, body, cookie) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : undefined;
  console.log(`${method} ${path} ${body ? JSON.stringify(body) : ''} -> ${res.status} ${text}`);
  return { status: res.status, body: json, cookie: res.headers.get('set-cookie')?.split(';')[0] };
}

const sql = (query) =>
  execFileSync('docker', ['exec', 'template-nest-ai-postgres-1', 'psql', '-U', 'app', '-d', DB, '-tAc', query], {
    encoding: 'utf8',
  }).trim();

async function lastMailTo(address) {
  for (let i = 0; i < 20; i++) {
    const search = await (await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${address}`)}&limit=1`)).json();
    if (search.messages?.length) {
      return (await fetch(`${MAILPIT}/message/${search.messages[0].ID}`)).json();
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No mail to ${address}`);
}

async function verified(email) {
  const message = await lastMailTo(email);
  const token = /token=([^"&\s]+)/.exec(message.HTML)[1];
  await call('POST', '/auth/email/verify', { token });
}

const login = async (email) => (await call('POST', '/auth/login', { email, password: PASSWORD })).cookie;

// Ana, named, owner of Acme, her email verified; Bia, a member without a
// name (an account from before names: the sign-up now requires one, so the
// name is cleared in the database), and Bia's role.
async function acme(biaRole) {
  const ana = mail('ana');
  const bia = mail('bia');
  await call('POST', '/auth/register', { name: 'Ana Souza', email: ana, password: PASSWORD, organizationName: 'Acme' });
  await verified(ana);
  const anaCookie = await login(ana);
  const [org] = (await call('GET', '/organizations', undefined, anaCookie)).body.items;
  await call('POST', `/organizations/${org.id}/invitations`, { email: bia, role: 'member' }, anaCookie);
  const invitation = await lastMailTo(bia);
  const invitationToken = /token=([^"&\s]+)/.exec(invitation.HTML)[1];
  await call('POST', '/auth/register', { name: 'Bia', email: bia, password: PASSWORD, invitationToken });
  console.log(`SQL: UPDATE users SET name = NULL WHERE email = '${bia}' -> ${sql(`UPDATE users SET name = NULL WHERE email = '${bia}' RETURNING name IS NULL`)}`);
  const biaCookie = await login(bia);
  const { body: members } = await call('GET', `/organizations/${org.id}/members`, undefined, anaCookie);
  const biaId = members.items.find((m) => m.email === bia).userId;
  if (biaRole !== 'member') {
    await call('PATCH', `/organizations/${org.id}/members/${biaId}`, { role: biaRole }, anaCookie);
  }
  return { org: org.id, ana, bia, anaCookie, biaCookie, biaId };
}

const scenarios = {
  async 'CA-01'() {
    const ana = mail('ana');
    const res = await call('POST', '/auth/register', { name: 'Ana Souza', email: ana, password: PASSWORD });
    check('register answers 201', res.status === 201, res.status);
    const cookie = await login(ana);
    const me = await call('GET', '/users/me', undefined, cookie);
    check('GET /users/me has name "Ana Souza"', me.body?.name === 'Ana Souza', me.body);
    const orgs = await call('GET', '/organizations', undefined, cookie);
    const items = orgs.body?.items ?? [];
    check(
      'one organization, "Minha organização", Ana as owner',
      items.length === 1 && items[0].name === 'Minha organização' && items[0].role === 'owner',
      items,
    );
  },
  async 'CA-02'() {
    const ana = mail('ana');
    const res = await call('POST', '/auth/register', { email: ana, password: PASSWORD, organizationName: 'Acme' });
    check('register answers 400', res.status === 400, res.status);
    check('code validation_error', res.body?.code === 'validation_error' || res.body?.type === '/problems/validation_error', res.body);
    const count = sql(`SELECT count(*) FROM users WHERE email = '${ana}'`);
    console.log(`SQL: SELECT count(*) FROM users WHERE email = '${ana}' -> ${count}`);
    check('no account created', count === '0', count);
  },
  async 'CA-03'() {
    const ana = mail('ana');
    await call('POST', '/auth/register', { name: 'Ana Souza', email: ana, password: PASSWORD });
    console.log(`SQL: UPDATE users SET name = NULL (an account without a name) -> ${sql(`UPDATE users SET name = NULL WHERE email = '${ana}' RETURNING name IS NULL`)}`);
    const cookie = await login(ana);
    const before = await call('GET', '/users/me', undefined, cookie);
    check('the account has no name', before.body?.name === null, before.body);
    const res = await call('PATCH', '/users/me', { name: '  Ana Souza  ' }, cookie);
    check('PATCH answers 200 with name "Ana Souza"', res.status === 200 && res.body?.name === 'Ana Souza', res.body);
    const me = await call('GET', '/users/me', undefined, cookie);
    check('GET /users/me has name "Ana Souza"', me.body?.name === 'Ana Souza', me.body);
  },
  async 'CA-04'() {
    const ana = mail('ana');
    await call('POST', '/auth/register', { name: 'Ana Souza', email: ana, password: PASSWORD });
    const cookie = await login(ana);
    const res = await call('PATCH', '/users/me', { name: '   ' }, cookie);
    check('PATCH answers 400 validation_error', res.status === 400 && res.body?.type === '/problems/validation_error', res.body);
    const me = await call('GET', '/users/me', undefined, cookie);
    check('the name stays "Ana Souza"', me.body?.name === 'Ana Souza', me.body);
  },
  async 'CA-05'() {
    const { org, ana, bia, anaCookie, biaId } = await acme('member');
    const created = await call('POST', `/organizations/${org}/tasks`, { title: 'Relatório', assigneeId: biaId }, anaCookie);
    const eva = mail('eva');
    await call('POST', `/organizations/${org}/invitations`, { email: eva, role: 'member' }, anaCookie);
    const task = await call('GET', `/organizations/${org}/tasks/${created.body.id}`, undefined, anaCookie);
    check('task author name "Ana Souza"', task.body?.author?.name === 'Ana Souza', task.body?.author);
    check('task assignee name null', task.body?.assignee?.name === null && task.body?.assignee?.email === bia, task.body?.assignee);
    const members = (await call('GET', `/organizations/${org}/members`, undefined, anaCookie)).body.items;
    check('member Ana "Ana Souza"', members.find((m) => m.email === ana)?.name === 'Ana Souza', members);
    check('member Bia null', members.find((m) => m.email === bia)?.name === null, members);
    const invitations = (await call('GET', `/organizations/${org}/invitations`, undefined, anaCookie)).body.items;
    const toEva = invitations.find((i) => i.email === eva);
    check('invitation invitedBy name "Ana Souza"', toEva?.invitedBy?.name === 'Ana Souza', toEva);
  },
  async 'CA-21'() {
    const { org, ana, bia, anaCookie } = await acme('owner');
    const biaCookie = await login(bia);
    const eva = mail('eva');
    const caio = mail('caio');
    await call('POST', `/organizations/${org}/invitations`, { email: eva, role: 'member' }, anaCookie);
    await call('POST', `/organizations/${org}/invitations`, { email: caio, role: 'member' }, biaCookie);
    const toEva = await lastMailTo(eva);
    const toCaio = await lastMailTo(caio);
    console.log(`Mail to ${eva}:\n${toEva.Text}`);
    console.log(`Mail to ${caio}:\n${toCaio.Text}`);
    check(`Eva's mail has "Ana Souza (${ana})"`, toEva.Text.includes(`Ana Souza (${ana})`), toEva.Text);
    check(`Caio's mail has "${bia}" convidou`, toCaio.Text.includes(`${bia} convidou`), toCaio.Text);
    check(`Caio's mail has no "Sem nome" nor "(${bia})"`, !toCaio.Text.includes('Sem nome') && !toCaio.Text.includes(`(${bia})`), toCaio.Text);
  },
};

await scenarios[process.argv[2]]();
process.exit(failed ? 1 : 0);
