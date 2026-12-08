import { useFakeApi } from '../../../../test/unit-api';
import { readEmailVerified } from './read-email-verified.api';

describe('readEmailVerified', () => {
  const fake = useFakeApi();

  it('tells a verified email', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    expect(await readEmailVerified(api)).toBe(true);
  });

  it('tells an email still to be verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    expect(await readEmailVerified(api)).toBe(false);
  });

  it('gives back null for an access token the API does not take', async () => {
    expect(await readEmailVerified(fake.client('expired'))).toBeNull();
  });

  it('gives back null when the API does not answer', async () => {
    fake.setState('offline');

    expect(await readEmailVerified(fake.client('a-token'))).toBeNull();
  });
});
