// The API scenarios (CA-01 to CA-05) against the compiled API, outside the
// tests: `node api.cjs CA-0N`.
const L = require('./lib.cjs');

const scenarios = {
  async 'CA-01'() {
    const ana = await L.signUp('ana', 'Acme');
    const cookie = await L.login(ana);
    console.log(`Dado: ${ana} logada, email verificado`);
    const res = await L.req('POST', '/organizations', { name: '  Globex  ' }, cookie);
    console.log(`Quando: POST /api/v1/organizations {"name":"  Globex  "} -> ${L.show(res)}`);
    L.expectStatus(res, 201, 'criação');
    const keys = Object.keys(res.body).sort().join(',');
    L.check(keys === 'createdAt,id,name,role,updatedAt', `campos ${keys}`);
    L.check(res.body.name === 'Globex' && res.body.role === 'owner', 'name/role');
    const items = await L.organizationsOf(cookie);
    console.log(`E: GET /api/v1/organizations -> ${JSON.stringify(items)}`);
    const listed = items.find((o) => o.id === res.body.id);
    L.check(listed && listed.name === 'Globex' && listed.role === 'owner', 'Globex listada como owner');
    console.log('OK: 201 Globex owner, listada com role owner');
  },

  async 'CA-02'() {
    const ana = await L.signUp('ana', 'Acme');
    const anaCookie = await L.login(ana);
    const [acme] = await L.organizationsOf(anaCookie);
    const bia = await L.invitedAndLeft('bia', anaCookie, acme.id);
    const before = await L.organizationsOf(bia.cookie);
    console.log(`Dado: ${bia.email} cadastrada pelo convite da Acme e saiu dela; GET /organizations -> items ${JSON.stringify(before)}`);
    L.check(before.length === 0, 'lista vazia antes');
    const res = await L.req('POST', '/organizations', { name: 'Initech' }, bia.cookie);
    console.log(`Quando: POST /api/v1/organizations {"name":"Initech"} -> ${L.show(res)}`);
    L.expectStatus(res, 201, 'criação');
    L.check(res.body.role === 'owner', 'role owner');
    const after = await L.organizationsOf(bia.cookie);
    console.log(`E: GET /api/v1/organizations -> ${JSON.stringify(after)}`);
    L.check(after.length === 1 && after[0].id === res.body.id && after[0].name === 'Initech', 'só a Initech');
    console.log('OK: 201 owner, lista só a Initech');
  },

  async 'CA-03'() {
    const ana = await L.signUp('ana', 'Acme');
    const cookie = await L.login(ana);
    const before = L.countOrganizations();
    console.log(`Dado: ${ana} logada, email verificado; organizações no banco: ${before}`);
    const res = await L.req('POST', '/organizations', { name: '   ' }, cookie);
    console.log(`Quando: POST /api/v1/organizations {"name":"   "} -> ${L.show(res)}`);
    L.expectStatus(res, 400, 'nome em branco');
    L.check(res.headers.get('content-type').startsWith('application/problem+json'), 'problem+json');
    L.check(res.body.type === '/problems/validation_error', 'validation_error');
    L.check(res.body.errors.some((e) => e.path === 'name'), 'erro em name');
    const after = L.countOrganizations();
    console.log(`E: organizações no banco: ${after}`);
    L.check(after === before, 'nada gravado');
    console.log('OK: 400 validation_error em name, nada gravado');
  },

  async 'CA-04'() {
    const carla = await L.signUp('carla', 'Oficina', { verified: false });
    const cookie = await L.login(carla);
    const before = L.countOrganizations();
    console.log(`Dado: ${carla} logada, email não verificado; organizações no banco: ${before}`);
    const res = await L.req('POST', '/organizations', { name: 'Globex' }, cookie);
    console.log(`Quando: POST /api/v1/organizations {"name":"Globex"} -> ${L.show(res)}`);
    L.expectStatus(res, 403, 'email não verificado');
    L.check(res.body.type === '/problems/email_unverified', 'email_unverified');
    const after = L.countOrganizations();
    console.log(`E: organizações no banco: ${after}`);
    L.check(after === before, 'nada gravado');
    console.log('OK: 403 email_unverified, nada gravado');
  },

  async 'CA-05'() {
    const ana = await L.signUp('ana', 'Acme');
    const cookie = await L.login(ana);
    for (let i = 1; i <= 10; i++) {
      L.expectStatus(await L.req('POST', '/organizations', { name: `Org ${i}` }, cookie), 201, `criação ${i}`);
    }
    console.log(`Dado: ${ana} criou 10 organizações (10 x 201)`);
    const res = await L.req('POST', '/organizations', { name: 'Globex' }, cookie);
    console.log(`Quando: POST /api/v1/organizations {"name":"Globex"} -> ${L.show(res)}; Retry-After ${res.headers.get('retry-after')}`);
    L.expectStatus(res, 429, '11ª criação');
    L.check(res.body.type === '/problems/too_many_requests', 'too_many_requests');
    // Another account does not share the counter.
    const other = await L.signUp('dani', 'Outra');
    const otherRes = await L.req('POST', '/organizations', { name: 'Globex' }, await L.login(other));
    console.log(`E: outra conta, ${other}, cria -> ${otherRes.status}`);
    L.expectStatus(otherRes, 201, 'outra conta');
    console.log('OK: 429 too_many_requests na 11ª; o contador é por usuário');
  },
};

const scenario = scenarios[process.argv[2]];
if (!scenario) throw new Error(`cenário desconhecido: ${process.argv[2]}`);
L.run(scenario);
