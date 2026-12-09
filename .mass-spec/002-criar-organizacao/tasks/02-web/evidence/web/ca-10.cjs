// CA-10: the API answers 429 too_many_requests to the creation (ana already
// created 10 in 10 minutes): the alert "Muitas tentativas. Aguarde um minuto
// e tente de novo.", she stays on /organizations/new.
const L = require('./lib.cjs');

L.run(async () => {
  const ana = await L.registerOwner('ana', 'Acme');
  const cookie = await L.login(ana);
  for (let i = 1; i <= 10; i++) {
    L.expectStatus(await L.req('POST', '/organizations', { name: `Org ${i}` }, cookie), 201, `criação ${i}`);
  }
  const probe = await L.req('POST', '/organizations', { name: 'Sonda' }, cookie);
  L.expectStatus(probe, 429, 'criação 11 pela API');
  console.log(`Dado: ${ana} criou 10 organizações; a API responde ${probe.status} ${probe.body.type} à criação`);

  const { browser, page } = await L.webSignIn(ana);
  try {
    await page.goto('/organizations/new');
    await page.getByLabel('Nome', { exact: true }).fill('Globex');
    await L.createButton(page).click();
    console.log('Quando: envia o formulário de /organizations/new com "Globex"');

    const alert = L.formAlert(page);
    await alert.getByText('Muitas tentativas. Aguarde um minuto e tente de novo.').waitFor();
    const path = new URL(page.url()).pathname;
    L.check(path === '/organizations/new', `URL: ${page.url()}`);
    const items = await L.organizationsOf(cookie);
    L.check(!items.some((one) => one.name === 'Globex'), 'Globex foi criada');
    console.log(`Então: o alerta diz "${(await alert.textContent()).trim()}"`);
    console.log(`E: ela continua em ${path}; a Globex não existe na API`);
    console.log('OK');
  } finally {
    await browser.close();
  }
});
