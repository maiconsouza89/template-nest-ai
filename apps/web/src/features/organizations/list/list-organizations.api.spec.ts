import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { listOrganizations } from './list-organizations.api';

describe('listOrganizations', () => {
  const fake = useFakeApi();

  /** Creates an organization of which ana is a member; its id. */
  const createOrganization = async (name: string) =>
    (
      (await fake.drive('POST', '/__organizations', {
        name,
        members: [{ email: 'ana@example.com', role: 'member' }],
      })) as { id: string }
    ).id;

  it('gives back the first page of the organizations of the account', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listOrganizations(api);

    expect(answer).toEqual({
      ok: true,
      status: 200,
      data: {
        items: [
          expect.objectContaining({
            id: FAKE_ORGANIZATION.id,
            name: 'Acme',
            role: 'owner',
          }),
        ],
        nextCursor: null,
      },
    });
  });

  it('gives back 20 organizations a page, and the cursor of the next', async () => {
    const ids = [];
    for (let index = 1; index <= 20; index += 1) {
      ids.push(await createOrganization(`Organização ${index}`));
    }
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listOrganizations(api);

    expect(answer.ok && answer.data.items).toHaveLength(20);
    expect(answer.ok && answer.data.nextCursor).toBe(ids[18]);
  });

  it('gives back the page after the cursor', async () => {
    const globex = await createOrganization('Globex');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listOrganizations(api, FAKE_ORGANIZATION.id);

    expect(answer.ok && answer.data).toEqual({
      items: [expect.objectContaining({ id: globex, role: 'member' })],
      nextCursor: null,
    });
  });

  it('gives back the 401 when the API refuses the session', async () => {
    const answer = await listOrganizations(fake.client());

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('gives back no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await listOrganizations(api)).toEqual({ ok: false });
  });

  it('gives back the logo the fake gives an organization, null for the others (05-web-avatar)', async () => {
    const globex = await createOrganization('Globex');
    await fake.setLogo('Acme', fake.imageUrl('acme'));
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listOrganizations(api);

    expect(answer.ok && answer.data.items).toEqual([
      expect.objectContaining({
        id: FAKE_ORGANIZATION.id,
        logoUrl: fake.imageUrl('acme'),
      }),
      expect.objectContaining({ id: globex, logoUrl: null }),
    ]);
  });

  it('serves the images of the logos and the photos, and 404 for another path (05-web-avatar)', async () => {
    const image = await fetch(fake.imageUrl('acme'));
    const gone = await fetch(
      fake.imageUrl('acme').replace('/acme', '/gone/acme'),
    );
    const bytes = new Uint8Array(await image.arrayBuffer());

    expect(image.status).toBe(200);
    expect(image.headers.get('content-type')).toBe('image/webp');
    // A WebP: RIFF, then WEBP.
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('RIFF');
    expect(new TextDecoder().decode(bytes.slice(8, 12))).toBe('WEBP');
    expect(gone.status).toBe(404);
  });
});
