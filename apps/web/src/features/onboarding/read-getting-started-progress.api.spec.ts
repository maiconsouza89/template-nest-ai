import { FAKE_ORGANIZATION } from '../../../test/fake-api';
import { useFakeApi } from '../../../test/unit-api';
import { readGettingStartedProgress } from './read-getting-started-progress.api';

const ACME = { id: FAKE_ORGANIZATION.id, name: 'Acme Ltda' };

describe('readGettingStartedProgress', () => {
  const fake = useFakeApi();

  it('gives none done for the organization of a sign-up, with nothing in it', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const progress = await readGettingStartedProgress(api, {
      id: FAKE_ORGANIZATION.id,
      name: 'Minha organização',
    });

    expect(progress).toEqual({
      steps: { organization: false, invitations: false, task: false },
      done: 0,
      next: 'organization',
    });
  });

  it('gives the organization done once renamed, the invitations next', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const progress = await readGettingStartedProgress(api, ACME);

    expect(progress).toEqual({
      steps: { organization: true, invitations: false, task: false },
      done: 1,
      next: 'invitations',
    });
  });

  it('counts a pending invitation as the invitations done', async () => {
    await fake.invite('bruno@acme.com.br');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const progress = await readGettingStartedProgress(api, ACME);

    expect(progress).toMatchObject({
      steps: { invitations: true },
      done: 2,
      next: 'task',
    });
  });

  it('counts another member, with no invitation, as the invitations done', async () => {
    await fake.addMember('bia@example.com', 'member');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const progress = await readGettingStartedProgress(api, ACME);

    expect(progress).toMatchObject({
      steps: { invitations: true },
      next: 'task',
    });
  });

  it('gives no step left once all are done', async () => {
    await fake.invite('bruno@acme.com.br');
    await fake.drive('POST', '/__tasks', { title: 'Agendar reunião' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const progress = await readGettingStartedProgress(api, ACME);

    expect(progress).toEqual({
      steps: { organization: true, invitations: true, task: true },
      done: 3,
      next: null,
    });
  });

  it('counts the task alone, with the steps before it left', async () => {
    await fake.drive('POST', '/__tasks', { title: 'Agendar reunião' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const progress = await readGettingStartedProgress(api, {
      id: FAKE_ORGANIZATION.id,
      name: 'Minha organização',
    });

    expect(progress).toMatchObject({ done: 1, next: 'organization' });
  });

  it('gives null when the API refuses a reading', async () => {
    const api = fake.client();

    expect(await readGettingStartedProgress(api, ACME)).toBeNull();
  });

  it('gives null when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await readGettingStartedProgress(api, ACME)).toBeNull();
  });
});
