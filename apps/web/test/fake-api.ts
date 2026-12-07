import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

// A stand-in for the API, for the tests of the web: it answers `/health` and
// `/ready` with the bodies of the API. `POST /__state` with `{ "state" }`
// changes what it answers:
//   ok             both probes answer 200;
//   database-down  `/ready` answers the 503 problem of the API;
//   offline        the socket closes with no response, as when the API is down.

export type FakeApiState = 'ok' | 'database-down' | 'offline';

const STATES: readonly string[] = ['ok', 'database-down', 'offline'];

const LIVE = { status: 'ok', info: {}, error: {}, details: {} };
const DATABASE = { database: { status: 'up', responseTime: 3 } };
const READY = { status: 'ok', info: DATABASE, error: {}, details: DATABASE };
const NOT_READY = {
  type: '/problems/service_unavailable',
  title: 'Service Unavailable',
  status: 503,
  detail: 'The service is not ready.',
};

export interface FakeApi {
  url: string;
  setState(state: FakeApiState): void;
  close(): Promise<void>;
}

/** Starts the fake API; port 0 picks a free one. */
export async function startFakeApi(
  port = 0,
  host = '127.0.0.1',
): Promise<FakeApi> {
  let state: FakeApiState = 'ok';
  const server: Server = createServer((req, res) => {
    const json = (status: number, body: unknown, type = 'application/json') => {
      res.writeHead(status, { 'Content-Type': type });
      res.end(JSON.stringify(body));
    };
    if (req.method === 'POST' && req.url === '/__state') {
      let body = '';
      req.on('data', (chunk: Buffer) => (body += chunk.toString()));
      req.on('end', () => {
        const next: unknown = JSON.parse(body).state;
        if (typeof next !== 'string' || !STATES.includes(next)) {
          return json(400, { error: `Unknown state: ${String(next)}` });
        }
        state = next as FakeApiState;
        json(200, { state });
      });
      return;
    }
    if (state === 'offline') return void req.socket.destroy();
    if (req.url === '/health') return json(200, LIVE);
    if (req.url === '/ready') {
      return state === 'ok'
        ? json(200, READY)
        : json(503, NOT_READY, 'application/problem+json');
    }
    json(404, { error: 'Not found' });
  });
  await new Promise<void>((resolve) => server.listen(port, host, resolve));
  const { port: listening } = server.address() as AddressInfo;
  return {
    url: `http://${host}:${listening}`,
    setState: (next) => {
      state = next;
    },
    close: () =>
      new Promise((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

// Run as a script, by the `webServer` of playwright.config.ts and, in a
// container, by test/image/smoke.sh, which sets HOST to be reachable.
if (import.meta.main) {
  const { url } = await startFakeApi(
    Number(process.env.PORT),
    process.env.HOST,
  );
  console.log(`Fake API listening on ${url}.`);
}
