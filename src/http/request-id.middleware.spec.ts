import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import {
  ensureRequestId,
  requestIdMiddleware,
} from './request-id.middleware.js';

function run(incoming?: string) {
  const req = new IncomingMessage(new Socket());
  if (incoming !== undefined) req.headers['x-request-id'] = incoming;
  const res = new ServerResponse(req);
  const next = vi.fn();
  requestIdMiddleware(req, res, next);
  expect(next).toHaveBeenCalledOnce();
  expect(res.getHeader('X-Request-Id')).toBe(ensureRequestId(req, res));
  return ensureRequestId(req, res);
}

describe('requestIdMiddleware', () => {
  it('reuses a valid id sent by the client', () => {
    expect(run('abc-123_x.y')).toBe('abc-123_x.y');
  });

  it('generates a UUID when the client sends none', () => {
    expect(run()).toMatch(/^[0-9a-f-]{36}$/);
  });

  it.each([
    ['unsafe characters', 'abc\n<script>'],
    ['more than 128 characters', 'a'.repeat(129)],
    ['an empty value', ''],
  ])('replaces an id with %s', (_case, incoming) => {
    const id = run(incoming);
    expect(id).not.toBe(incoming);
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
  });
});
