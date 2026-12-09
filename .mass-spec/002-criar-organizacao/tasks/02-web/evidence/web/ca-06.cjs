// CA-06: carla, member of no organization, opens /organizations on the web:
// the empty list, with the link "Criar organização" to /organizations/new.
const L = require('./lib.cjs');

L.run(async () => {
  // Dado: carla signs up from an invitation of Acme and leaves it.
  const ana = await L.registerOwner('ana', 'Acme');
  const anaCookie = await L.login(ana);
  const [acme] = await L.organizationsOf(anaCookie);
  const carla = L.emailOf('carla');
  L.expectStatus(
    await L.req('POST', `/organizations/${acme.id}/invitations`, { email: carla, role: 'member' }, anaCookie),
    201,
    'convite',
  );
  const token = await L.mailToken(carla, 'accept-invitation');
  L.expectStatus(
    await L.req('POST', '/auth/register', { email: carla, password: L.PASSWORD, invitationToken: token }),
    201,
    'cadastro pelo convite',
  );
  const { browser, page } = await L.webSignIn(carla);
  try {
    const carlaCookie = await L.login(carla);
    L.expectStatus(
      await L.req('DELETE', `/organizations/${acme.id}/membership`, undefined, carlaCookie),
      204,
      'saída da Acme',
    );
    L.check((await L.organizationsOf(carlaCookie)).length === 0, 'carla ainda tem organização');
    console.log(`Dado: ${carla} logada no web, membro de nenhuma organização (GET /organizations -> [])`);

    // Quando: she opens /organizations.
    await page.goto('/organizations');
    const main = page.getByRole('main');
    await main.getByText('Você não é membro de nenhuma organização.').waitFor();
    console.log('Então: a página mostra "Você não é membro de nenhuma organização."');
    const link = main.getByRole('link', { name: 'Criar organização' });
    const href = await link.getAttribute('href');
    L.check(href === '/organizations/new', `href do link: ${href}`);
    await link.click();
    await page.waitForURL('**/organizations/new');
    await page.getByRole('heading', { level: 1, name: 'Criar organização' }).waitFor();
    console.log(`E: o link "Criar organização" (href ${href}) leva a ${new URL(page.url()).pathname}, título "Criar organização"`);
    console.log('OK');
  } finally {
    await browser.close();
  }
});
