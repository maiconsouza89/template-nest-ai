// CA-09: carla, email not verified, creates "Globex": the alert "Confirme
// seu email para criar uma organização." with a link to /account; she stays.
const L = require('./lib.cjs');

L.run(async () => {
  const carla = await L.registerOwner('carla', 'Oficina da Carla', { verified: false });
  const { browser, page } = await L.webSignIn(carla);
  try {
    await page.goto('/organizations/new');
    console.log(`Dado: ${carla} logada, email não verificado, em /organizations/new`);

    await page.getByLabel('Nome', { exact: true }).fill('Globex');
    await L.createButton(page).click();
    console.log('Quando: preenche "Nome" com "Globex" e clica em "Criar organização"');

    const alert = L.formAlert(page);
    await alert.getByText('Confirme seu email para criar uma organização.').waitFor();
    const links = await alert.getByRole('link').evaluateAll((all) =>
      all.map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href')}`),
    );
    L.check(links.some((l) => l.endsWith('-> /account')), `links do alerta: ${links}`);
    const path = new URL(page.url()).pathname;
    L.check(path === '/organizations/new', `URL: ${page.url()}`);
    const items = await L.organizationsOf(await L.login(carla));
    L.check(items.length === 1, `organizações de carla: ${JSON.stringify(items)}`);
    console.log(`Então: o alerta diz "${(await alert.textContent()).trim()}", links: ${links.join(', ')}`);
    console.log(`E: ela continua em ${path}; na API, carla segue só com a Oficina da Carla`);
    console.log('OK');
  } finally {
    await browser.close();
  }
});
