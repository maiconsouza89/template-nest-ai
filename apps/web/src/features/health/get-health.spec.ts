import { createApiClient } from '@/lib/api/client';
import { type FakeApi, startFakeApi } from '../../../test/fake-api';
import { getHealth } from './get-health';

describe('getHealth', () => {
  let api: FakeApi;

  beforeAll(async () => {
    api = await startFakeApi();
    // Before the first call: the client reads the environment once.
    vi.stubEnv('API_URL', api.url);
    vi.stubEnv('SESSION_SECRET', Buffer.alloc(32, 7).toString('base64'));
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await api.close();
  });

  it('reports the API and the database up', async () => {
    api.setState('ok');

    expect(await getHealth(createApiClient())).toEqual({
      api: 'up',
      database: 'up',
    });
  });

  it('reports the database down when /ready answers 503', async () => {
    api.setState('database-down');

    expect(await getHealth(createApiClient())).toEqual({
      api: 'up',
      database: 'down',
    });
  });

  it('reports the API down, without throwing, when it does not answer', async () => {
    api.setState('offline');

    expect(await getHealth(createApiClient())).toEqual({
      api: 'down',
      database: 'unknown',
    });
  });
});
