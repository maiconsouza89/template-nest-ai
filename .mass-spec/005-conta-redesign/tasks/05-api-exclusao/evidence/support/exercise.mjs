// Exercises the scenarios of 05-api-exclusao against the real API (node dist/main)
// with PostgreSQL (database verify_05_api_exclusao) and Mailpit.
// Usage: node exercise.mjs CA-NN [apiBaseUrl]
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const scenario = process.argv[2];
const BASE = process.argv[3] ?? 'http://localhost:4955';
const MAILPIT = 'http://localhost:8025';
const PASSWORD = 'correct horse battery';
const RUN = `${Date.now().toString(36)}${randomBytes(2).toString('hex')}`;
const addr = (name) => `${name}.v05${RUN}@example.com`;

let failed = false;
const check = (ok, what) => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${what}`);
  if (!ok) failed = true;
};
const sql = (query) =>
  execFileSync(
    'docker',
    ['exec', 'template-nest-ai-postgres-1', 'psql', '-U', 'app', '-d', 'verify_05_api_exclusao', '-At', '-c', query],
    { encoding: 'utf8' },
  ).trim();
const ip = () => `198.51.100.${1 + Math.floor(Math.random() * 250)}`;

async function api(method, path, { cookie, body } = {}) {
  const headers = { 'X-Forwarded-For': ip() };
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, body: json, text };
}

async function account(name, organizationName) {
  const email = addr(name);
  const reg = await api('POST', '/auth/register', {
    body: { name, email, password: PASSWORD, organizationName },
  });
  if (reg.status !== 201) throw new Error(`register ${email}: ${reg.status} ${reg.text}`);
  sql(`update users set email_verified = true where email = '${email}'`);
  const login = await api('POST', '/auth/login', { body: { email, password: PASSWORD } });
  const cookie = login.headers.getSetCookie().find((c) => c.startsWith('__Host-sid='));
  const organizationId = sql(
    `select organization_id from organization_members where user_id = '${reg.body.id}'`,
  );
  return { id: reg.body.id, email, cookie: cookie.split(';')[0], organizationId };
}
const addMember = (organizationId, user, role) =>
  sql(`insert into organization_members (organization_id, user_id, role) values ('${organizationId}', '${user.id}', '${role}')`);
const invitation = (organizationId, email, inviter) => {
  const token = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(token).digest('hex');
  sql(`insert into organization_invitations (id, organization_id, email, role, invited_by, token_hash, expires_at)
       values ('${randomUUID()}', '${organizationId}', '${email}', 'member', '${inviter.id}', '${hash}', now() + interval '1 day')`);
  return token;
};
const orgExists = (id) => sql(`select count(*) from organizations where id = '${id}'`) === '1';
const orphanOrganizations = () =>
  sql(`select count(*) from (select organization_id from organization_members group by organization_id
       having bool_or(role = 'owner') = false) o`);
async function mailsTo(email) {
  const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
  return (await res.json()).messages ?? [];
}
const show = (label, res) => console.log(`${label}: ${res.status} ${res.text || '(no body)'}`);

const scenarios = {
  async 'CA-14'() {
    const ana = await account('ana', 'Acme');
    const bia = await account('bia', 'Bia');
    const caio = await account('caio', 'Beta');
    addMember(ana.organizationId, bia, 'member');
    addMember(caio.organizationId, ana, 'owner');
    const solo = await api('POST', '/organizations', { cookie: ana.cookie, body: { name: 'Solo' } });
    check(solo.status === 201, `Ana creates Solo: ${solo.status}`);
    const res = await api('GET', '/users/me/deletion', { cookie: ana.cookie });
    show('GET /users/me/deletion', res);
    check(res.status === 200, 'answers 200');
    check(
      JSON.stringify(res.body) ===
        JSON.stringify({
          blockingOrganizations: [{ id: ana.organizationId, name: 'Acme' }],
          organizationsToDelete: [{ id: solo.body.id, name: 'Solo' }],
        }),
      'blockingOrganizations only Acme, organizationsToDelete only Solo, Beta in neither',
    );
  },

  async 'CA-15'() {
    const ana = await account('ana', 'Solo');
    const caio = await account('caio', 'Beta');
    const beta = caio.organizationId;
    addMember(beta, ana, 'member');
    const soloTask = await api('POST', `/organizations/${ana.organizationId}/tasks`, {
      cookie: ana.cookie, body: { title: 'Solo task' },
    });
    const betaTask = await api('POST', `/organizations/${beta}/tasks`, {
      cookie: ana.cookie, body: { title: 'Beta task', assigneeId: ana.id },
    });
    check(soloTask.status === 201 && betaTask.status === 201, 'tasks created by Ana (Beta one assigned to her)');
    invitation(beta, addr('eva'), ana);

    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } });
    show('DELETE /users/me', res);
    const setCookie = res.headers.getSetCookie();
    console.log(`Set-Cookie: ${setCookie.join(' | ')}`);
    check(res.status === 204 && res.text === '', 'answers 204, no body');
    check(setCookie.some((c) => /^__Host-sid=;/.test(c)), 'Set-Cookie clears __Host-sid');
    const me = await api('GET', '/users/me', { cookie: ana.cookie });
    check(me.status === 401, `Ana's session now gets ${me.status}`);
    check(!orgExists(ana.organizationId), 'Solo no longer exists');
    check(sql(`select count(*) from tasks where id = '${soloTask.body.id}'`) === '0', 'Solo task no longer exists');
    const members = await api('GET', `/organizations/${beta}/members?limit=100`, { cookie: caio.cookie });
    console.log(`Beta members: ${JSON.stringify(members.body.items.map((m) => m.email))}`);
    check(members.body.items.every((m) => m.userId !== ana.id) && members.body.items.length === 1, 'Beta continues, without Ana');
    const task = await api('GET', `/organizations/${beta}/tasks/${betaTask.body.id}`, { cookie: caio.cookie });
    console.log(`Beta task: author=${JSON.stringify(task.body.author)} assignee=${JSON.stringify(task.body.assignee)}`);
    check(task.status === 200 && task.body.author === null && task.body.assignee === null, 'Beta task without author and without assignee');
    const invs = await api('GET', `/organizations/${beta}/invitations`, { cookie: caio.cookie });
    console.log(`Beta invitations: ${JSON.stringify(invs.body.items)}`);
    check(invs.body.items.length === 1 && invs.body.items[0].email === addr('eva') && invs.body.items[0].invitedBy === null,
      'invitation to eva pending, with invitedBy: null');
  },

  async 'CA-16'() {
    const ana = await account('ana', 'Acme');
    const bia = await account('bia', 'Bia');
    addMember(ana.organizationId, bia, 'member');
    const sessionsBefore = sql(`select count(*) from sessions where user_id = '${ana.id}'`);
    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } });
    show('DELETE /users/me', res);
    check(res.status === 409 && res.body.type === '/problems/sole_owner', '409 sole_owner');
    check(res.headers.get('content-type')?.startsWith('application/problem+json'), 'problem+json');
    check(res.body.detail === 'The account is the only owner of organizations with other members.' &&
      res.body.title === 'Conflict' && res.body.instance === '/api/v1/users/me' && typeof res.body.requestId === 'string',
      'body as in the contract');
    const me = await api('GET', '/users/me', { cookie: ana.cookie });
    check(me.status === 200, `account and session still valid: GET /users/me ${me.status}`);
    check(sql(`select count(*) from sessions where user_id = '${ana.id}'`) === sessionsBefore, `sessions unchanged (${sessionsBefore})`);
    const members = await api('GET', `/organizations/${ana.organizationId}/members?limit=100`, { cookie: ana.cookie });
    check(members.body.items.length === 2, `Acme still with ${members.body.items.length} members`);
  },

  async 'CA-17'() {
    const ana = await account('ana', 'Solo');
    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: 'not the password' } });
    show('DELETE /users/me (wrong password)', res);
    check(res.status === 422 && res.body.type === '/problems/invalid_password', '422 invalid_password');
    const me = await api('GET', '/users/me', { cookie: ana.cookie });
    check(me.status === 200, `session still valid: ${me.status}`);
    const login = await api('POST', '/auth/login', { body: { email: ana.email, password: PASSWORD } });
    check(login.status === 200, `account still valid, login: ${login.status}`);
    check(orgExists(ana.organizationId), 'Solo still exists');
  },

  async 'CA-18'() {
    const outcomes = {};
    // The DELETE hashes the password before its transaction: the acceptance
    // starts later and later, so both orders happen.
    for (let round = 0; round < 12; round++) {
      const ana = await account(`ana${round}`, 'Solo');
      const bia = await account(`bia${round}`, `Bia${round}`);
      const token = invitation(ana.organizationId, bia.email, ana);
      const [del, acc] = await Promise.all([
        api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } }),
        new Promise((r) => setTimeout(r, round * 100)).then(() =>
          api('POST', '/organizations/invitations/accept', { cookie: bia.cookie, body: { token } })),
      ]);
      const biaInSolo = sql(`select count(*) from organization_members m join organizations o on o.id = m.organization_id
        where m.user_id = '${bia.id}' and o.name = 'Solo'`);
      let outcome;
      if (acc.status >= 200 && acc.status < 300) {
        outcome = 'accept first';
        check(del.status === 409 && del.body.type === '/problems/sole_owner', `round ${round}: accept ${acc.status}, deletion ${del.status} ${del.body?.type ?? ''}`);
        check(biaInSolo === '1' && orgExists(ana.organizationId), `round ${round}: Solo kept with Bia`);
      } else {
        outcome = 'deletion first';
        check(del.status === 204, `round ${round}: deletion ${del.status}, accept ${acc.status} ${acc.body?.type ?? ''}`);
        check(biaInSolo === '0', `round ${round}: Bia member of no "Solo"`);
      }
      outcomes[outcome] = (outcomes[outcome] ?? 0) + 1;
      check(orphanOrganizations() === '0', `round ${round}: no organization with members and no owner`);
    }
    console.log(`outcomes: ${JSON.stringify(outcomes)}`);
  },

  async 'CA-19'() {
    const ana = await account('ana', 'Solo');
    const before = (await mailsTo(ana.email)).length;
    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } });
    show('DELETE /users/me', res);
    check(res.status === 204, '204');
    await new Promise((r) => setTimeout(r, 1000));
    const mails = (await mailsTo(ana.email)).slice(0, (await mailsTo(ana.email)).length - before);
    check(mails.length === 1, `one new email to ${ana.email}`);
    const msg = await (await fetch(`${MAILPIT}/api/v1/message/${mails[0].ID}`)).json();
    console.log(`Subject: ${msg.Subject}\nTo: ${msg.To.map((t) => t.Address).join(', ')}\n--- text ---\n${msg.Text}`);
    check(msg.Subject === 'Sua conta foi excluída', 'subject "Sua conta foi excluída"');
    check(msg.Text.includes('Solo') && msg.HTML.includes('<li>Solo</li>'), 'brings "Solo"');
    const others = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`v05${RUN}`)}`)).json();
    const notAna = (others.messages ?? []).filter((m) => !m.To.some((t) => t.Address === ana.email));
    check(notAna.length === 0, `no other mailbox of this run got email (${notAna.length})`);
  },

  async 'CA-20'() {
    const ana = await account('ana', 'Solo');
    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } });
    show('DELETE /users/me (SMTP failing)', res);
    check(res.status === 204, '204 though the email failed');
    const login = await api('POST', '/auth/login', { body: { email: ana.email, password: PASSWORD } });
    show('POST /auth/login', login);
    check(login.status === 401, 'login refused');
    check(sql(`select count(*) from users where email = '${ana.email}'`) === '0', 'account gone from the database');
  },
};

await scenarios[scenario]();
console.log(failed ? 'RESULT: FAIL' : 'RESULT: PASS');
process.exit(failed ? 1 : 0);
