import { useFakeApi } from '../../../test/unit-api';
import { getHealth } from './get-health.api';

describe('getHealth', () => {
  const fake = useFakeApi();

  it('reports the API and the database up', async () => {
    fake.setState('ok');

    expect(await getHealth(fake.client())).toEqual({
      api: 'up',
      database: 'up',
    });
  });

  it('reports the database down when /ready answers 503', async () => {
    fake.setState('database-down');

    expect(await getHealth(fake.client())).toEqual({
      api: 'up',
      database: 'down',
    });
  });

  it('reports the API down, without throwing, when it does not answer', async () => {
    fake.setState('offline');

    expect(await getHealth(fake.client())).toEqual({
      api: 'down',
      database: 'unknown',
    });
  });
});
