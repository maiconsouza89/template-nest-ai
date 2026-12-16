import { headers } from 'next/headers';
import { createApiClient } from './client';
import { getRequestApi } from './request-api';

vi.mock('next/headers', () => ({ headers: vi.fn() }));
vi.mock('./client', () => ({ createApiClient: vi.fn() }));

/** The headers of the request of the browser, as `headers()` gives them. */
const browserSends = (sent: Record<string, string>) =>
  vi
    .mocked(headers)
    .mockResolvedValue(
      new Headers(sent) as unknown as Awaited<ReturnType<typeof headers>>,
    );

describe('getRequestApi', () => {
  beforeEach(() => vi.mocked(createApiClient).mockClear());

  it('repeats the user agent and the forwarded IP of the browser, and nothing else', async () => {
    browserSends({
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0',
      'x-forwarded-for': '203.0.113.7',
      origin: 'https://example.com',
      cookie: 'other=1',
    });

    await getRequestApi('token-1');

    expect(createApiClient).toHaveBeenCalledWith({
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0',
      'X-Forwarded-For': '203.0.113.7',
      Cookie: '__Host-sid=token-1',
    });
  });

  it('sends no user agent when the browser sent none', async () => {
    browserSends({});

    await getRequestApi();

    expect(createApiClient).toHaveBeenCalledWith({});
  });

  it('cuts a user agent longer than 512 characters', async () => {
    browserSends({ 'user-agent': 'a'.repeat(600) });

    await getRequestApi();

    expect(createApiClient).toHaveBeenCalledWith({
      'User-Agent': 'a'.repeat(512),
    });
  });
});
