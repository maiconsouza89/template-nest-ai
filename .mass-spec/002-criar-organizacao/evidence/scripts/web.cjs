// The web scenarios (CA-06 to CA-10) against the production web and the
// compiled API, outside the tests: `node web.cjs CA-NN`.
const L = require('./lib.cjs');

const NEW = '/organizations/new';
const nameField = (page) => L.main(page).getByLabel('Nome', { exact: true });
const createButton = (page) => L.main(page).getByRole('button', { name: 'Criar organização' });
const pathOf = (page) => new URL(page.url()).pathname;

async function inBrowser(email, body) {
  const { browser, page } = await L.webSignIn(email);
  try {
    await body(page);
  } finally {
    await browser.close();
  }
}

async function submit(page, name) {
  await page.goto(NEW);
  await nameField(page).fill(name);
  await createButton(page).click();
}

const scenarios = {
  async 'CA-06'() {
    // The real sign-up always makes an organization: carla gets to none by
    // joining from an invitation and leaving.
    const ana = await L.signUp('ana', 'Acme');
    const anaCookie = await L.login(ana);
    const [acme] = await L.organizationsOf(anaCookie);
    const carla = await L.invitedAndLeft('carla', anaCookie, acme.id);
    L.check((await L.organizationsOf(carla.cookie)).length === 0, 'carla sem organização');
    console.log(`Dado: ${carla.email} logada, membro de nenhuma organização`);
    await inBrowser(carla.email, async (page) => {
      await page.goto('/organizations');
      console.log('Quando: abre /organizations');
      await L.main(page).getByText('Você não é membro de nenhuma organização.').waitFor();
      const link = L.main(page).getByRole('link', { name: 'Criar organização' });
      const href = await link.getAttribute('href');
      console.log(`Então: mostra "Você não é membro de nenhuma organização."; link "Criar organização" -> ${href}`);
      L.check(href === NEW, `href ${href}`);
      await link.click();
      await page.waitForURL(`**${NEW}`);
      const title = await page.getByRole('heading', { level: 1 }).textContent();
      console.log(`E: o clique leva a ${pathOf(page)}, título "${title}"`);
      L.check(title === 'Criar organização', 'título');
    });
    console.log('OK');
  },

  async 'CA-07'() {
    const ana = await L.signUp('ana', 'Acme');
    await inBrowser(ana, async (page) => {
      await page.goto(NEW);
      console.log(`Dado: ${ana} logada, email verificado, em ${pathOf(page)}`);
      await nameField(page).fill('Globex');
      await createButton(page).click();
      console.log('Quando: preenche "Nome" com "Globex" e clica em "Criar organização"');
      await page.waitForURL((url) => url.pathname !== NEW);
      const items = await L.organizationsOf(await L.login(ana));
      const globex = items.find((o) => o.name === 'Globex');
      L.check(globex && globex.role === 'owner', `Globex na API: ${JSON.stringify(items)}`);
      const status = page.getByRole('status').filter({ hasText: 'Organização Globex criada' });
      await status.waitFor();
      console.log(`Então: está em ${page.url()}, a Globex da API tem id ${globex.id}; alerta "${(await status.textContent()).trim()}"`);
      L.check(pathOf(page) === `/organizations/${globex.id}`, `caminho ${pathOf(page)}`);
    });
    console.log('OK');
  },

  async 'CA-08'() {
    const ana = await L.signUp('ana', 'Acme');
    const before = L.countOrganizations();
    await inBrowser(ana, async (page) => {
      console.log(`Dado: ${ana} em ${NEW}`);
      await submit(page, '   ');
      console.log('Quando: envia o formulário com "Nome" só com espaços');
      const error = L.main(page).getByText('Informe o nome da organização').first();
      await error.waitFor();
      const described = await nameField(page).getAttribute('aria-describedby');
      const invalid = await nameField(page).getAttribute('aria-invalid');
      const describedText = described
        ? await page.evaluate((ids) => ids.split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' | '), described)
        : '';
      console.log(`Então: o campo Nome tem aria-invalid=${invalid}, descrito por "${describedText}"`);
      L.check(invalid === 'true' && describedText.includes('Informe o nome da organização'), 'erro no campo Nome');
      console.log(`E: continua em ${pathOf(page)}; organizações no banco ${before} -> ${L.countOrganizations()}`);
      L.check(pathOf(page) === NEW, 'URL');
    });
    // Without JavaScript the Server Action itself answers the same.
    const { chromium } = require('@playwright/test');
    const browser = await chromium.launch();
    const context = await browser.newContext({ baseURL: L.WEB, javaScriptEnabled: false });
    const page = await context.newPage();
    try {
      await page.goto('/login');
      await page.getByLabel('Email', { exact: true }).fill(ana);
      await page.getByLabel('Senha', { exact: true }).fill('correct horse battery staple');
      await page.getByRole('button', { name: 'Entrar' }).click();
      await page.waitForURL((url) => url.pathname !== '/login');
      await submit(page, '   ');
      await page.waitForLoadState();
      const text = await L.main(page).textContent();
      console.log(`Sem JavaScript: em ${pathOf(page)}, a página mostra "Informe o nome da organização": ${text.includes('Informe o nome da organização')}`);
      L.check(text.includes('Informe o nome da organização') && pathOf(page) === NEW, 'sem JavaScript');
    } finally {
      await browser.close();
    }
    L.check(L.countOrganizations() === before, 'nada gravado');
    console.log('OK');
  },

  async 'CA-09'() {
    const carla = await L.signUp('carla', 'Oficina', { verified: false });
    await inBrowser(carla, async (page) => {
      console.log(`Dado: ${carla} logada, email não verificado, em ${NEW}`);
      await submit(page, 'Globex');
      console.log('Quando: preenche "Nome" com "Globex" e clica em "Criar organização"');
      const alert = L.main(page).getByRole('alert').filter({ hasText: 'Confirme seu email para criar uma organização.' });
      await alert.waitFor();
      const links = await alert.getByRole('link').evaluateAll((all) => all.map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href')}`));
      console.log(`Então: alerta "${(await alert.textContent()).trim()}"; links ${links.join(', ')}`);
      L.check(links.some((l) => l.endsWith('-> /account')), 'link para /account');
      console.log(`E: continua em ${pathOf(page)}`);
      L.check(pathOf(page) === NEW, 'URL');
    });
    const items = await L.organizationsOf(await L.login(carla));
    L.check(!items.some((o) => o.name === 'Globex'), 'Globex não criada');
    console.log('OK');
  },

  async 'CA-10'() {
    const ana = await L.signUp('ana', 'Acme');
    const cookie = await L.login(ana);
    for (let i = 1; i <= 10; i++) {
      L.expectStatus(await L.req('POST', '/organizations', { name: `Org ${i}` }, cookie), 201, `criação ${i}`);
    }
    console.log(`Dado: ${ana} criou 10 organizações; a API real responde 429 à próxima`);
    await inBrowser(ana, async (page) => {
      await submit(page, 'Globex');
      console.log(`Quando: envia o formulário de ${NEW} com "Globex"`);
      const alert = L.main(page).getByRole('alert').filter({ hasText: 'Muitas tentativas. Aguarde um minuto e tente de novo.' });
      await alert.waitFor();
      console.log(`Então: alerta "${(await alert.textContent()).trim()}"`);
      console.log(`E: continua em ${pathOf(page)}`);
      L.check(pathOf(page) === NEW, 'URL');
    });
    const items = await L.organizationsOf(cookie);
    L.check(!items.some((o) => o.name === 'Globex'), 'Globex não criada');
    console.log('OK');
  },
};

const scenario = scenarios[process.argv[2]];
if (!scenario) throw new Error(`cenário desconhecido: ${process.argv[2]}`);
L.run(scenario);
