// CA-07: ana, verified, creates "Globex" on /organizations/new: she lands
// on /organizations/<id of Globex>, with the notice "Organização Globex criada".
const L = require('./lib.cjs');

L.run(async () => {
  const ana = await L.registerOwner('ana', 'Acme');
  const { browser, page } = await L.webSignIn(ana);
  try {
    await page.goto('/organizations/new');
    console.log(`Dado: ${ana} logada, email verificado, em /organizations/new`);

    await page.getByLabel('Nome', { exact: true }).fill('Globex');
    await L.createButton(page).click();
    console.log('Quando: preenche "Nome" com "Globex" e clica em "Criar organização"');

    await page.waitForURL(/\/organizations\/[0-9a-f-]{36}(\?|$)/);
    const status = (await page.getByRole('status').textContent()).trim();
    L.check(status === 'Organização Globex criada', `alerta: ${status}`);
    const heading = (await page.getByRole('heading', { level: 1 }).textContent()).trim();
    const id = new URL(page.url()).pathname.split('/').at(-1);
    const items = await L.organizationsOf(await L.login(ana));
    const globex = items.find((one) => one.id === id);
    L.check(globex && globex.name === 'Globex' && globex.role === 'owner', `Globex na API: ${JSON.stringify(items)}`);
    console.log(`Então: em ${new URL(page.url()).pathname} (título "${heading}"), alerta "${status}"`);
    console.log(`E: na API, ${id} é a Globex, com ${ana} como ${globex.role}`);
    console.log('OK');
  } finally {
    await browser.close();
  }
});
