import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { findOnlyOrganization } from './find-only-organization.api';

describe('findOnlyOrganization', () => {
  const fake = useFakeApi();

  it('gives back the id of the organization of the account', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    expect(await findOnlyOrganization(api)).toBe(FAKE_ORGANIZATION.id);
  });

  it('gives back undefined for an account with no organization', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    expect(await findOnlyOrganization(api)).toBeUndefined();
  });

  it('gives back undefined when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await findOnlyOrganization(api)).toBeUndefined();
  });
});
