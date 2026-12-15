import { useFakeApi } from '../../../test/unit-api';
import { previewInvitation } from './preview-invitation.api';

describe('previewInvitation', () => {
  const fake = useFakeApi();

  it('gives back the invitation of a pending token', async () => {
    const token = await fake.invite('bia@example.com');

    expect(await previewInvitation(fake.client(), token)).toMatchObject({
      status: 'pending',
      preview: {
        organizationName: 'Acme',
        email: 'bia@example.com',
        role: 'member',
      },
    });
  });

  it.each(['', 'not-a-token'])(
    'tells the token %j is not valid',
    async (token) => {
      expect(await previewInvitation(fake.client(), token)).toEqual({
        status: 'invalid',
      });
    },
  );

  it('asks to wait at the limit of the API', async () => {
    await fake.drive('POST', '/__invitations/limit');

    expect(await previewInvitation(fake.client(), 'a-token')).toEqual({
      status: 'limited',
      message: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
    });
  });

  it('tells the invitation is unavailable when the API answers 503', async () => {
    const token = await fake.invite('bia@example.com');
    await fake.drive('POST', '/__invitations/unavailable');

    expect(await previewInvitation(fake.client(), token)).toEqual({
      status: 'unavailable',
    });
  });

  it('tells the invitation is unavailable when the API does not answer', async () => {
    fake.setState('offline');

    expect(await previewInvitation(fake.client(), 'a-token')).toEqual({
      status: 'unavailable',
    });
  });
});
