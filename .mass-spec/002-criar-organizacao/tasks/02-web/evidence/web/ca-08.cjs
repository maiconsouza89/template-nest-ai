// CA-08: ana sends the form of /organizations/new with a name of spaces:
// the field "Nome" tells "Informe o nome da organização", she stays there.
const L = require('./lib.cjs');

L.run(async () => {
  const ana = await L.registerOwner('ana', 'Acme');
  const { browser, page } = await L.webSignIn(ana);
  try {
    await page.goto('/organizations/new');
    console.log(`Dado: ${ana} em /organizations/new`);

    const name = page.getByLabel('Nome', { exact: true });
    await name.fill('   ');
    await L.createButton(page).click();
    console.log('Quando: envia o formulário com "Nome" só com espaços');

    const error = page
      .getByRole('group')
      .filter({ has: name })
      .locator('[data-slot="field-error"]');
    await error.waitFor();
    const text = (await error.textContent()).trim();
    L.check(text === 'Informe o nome da organização', `erro do campo: ${text}`);
    const described = await name.getAttribute('aria-invalid');
    await page.waitForTimeout(1000);
    const path = new URL(page.url()).pathname;
    L.check(path === '/organizations/new', `URL: ${page.url()}`);
    const items = await L.organizationsOf(await L.login(ana));
    L.check(items.length === 1, `organizações de ana: ${JSON.stringify(items)}`);
    console.log(`Então: o campo "Nome" mostra "${text}" (aria-invalid=${described})`);
    console.log(`E: ela continua em ${path}; na API, ana segue só com a Acme`);
    console.log('OK');
  } finally {
    await browser.close();
  }
});
