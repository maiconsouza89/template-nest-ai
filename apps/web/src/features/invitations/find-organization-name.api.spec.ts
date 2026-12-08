import { FAKE_ORGANIZATION } from '../../../test/fake-api';
import { useFakeApi } from '../../../test/unit-api';
import { findOrganizationName } from './find-organization-name.api';

describe('findOrganizationName', () => {
  const fake = useFakeApi();

  it('gives back the name of an organization of the account', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    expect(await findOrganizationName(api, FAKE_ORGANIZATION.id)).toBe('Acme');
  });

  it('gives back undefined for an organization of others', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    expect(
      await findOrganizationName(api, FAKE_ORGANIZATION.id),
    ).toBeUndefined();
  });

  it('gives back undefined when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(
      await findOrganizationName(api, FAKE_ORGANIZATION.id),
    ).toBeUndefined();
  });
});
