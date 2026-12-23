import { type ChildProcess, execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { type AddressInfo, createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

// The `test:journey` script: starts the containers of `compose.yml`, the
// built API and the built web, runs the journeys against them and removes it
// all at the end, passed, failed or interrupted. `next build` and `nest
// build` are not here: the `test:journey` task depends on them.

const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));
const JOURNEY_DIR = path('./');
const WEB_DIR = path('../../');
const API_DIST = path('../../../api/dist/');

// A name for each run: two at the same time do not meet, and neither meets
// the project of docker-compose.yml.
const PROJECT = `journey-${process.pid}-${Date.now().toString(36)}`;
const START_TIMEOUT_MS = 30_000;
// What a failure shows of the log of each server: its start is long.
const LOG_LINES = 40;

// The signals stop what is running, and the end of this file still runs.
const interruption = new AbortController();
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, () => interruption.abort());
}

/** Runs `command` to its end, with `env` on top of the environment. */
async function run(
  command: string,
  args: string[],
  env?: Record<string, string>,
): Promise<void> {
  interruption.signal.throwIfAborted();
  const child = spawn(command, args, {
    cwd: WEB_DIR,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  const stop = () => child.kill('SIGINT');
  interruption.signal.addEventListener('abort', stop);
  const [code] = await once(child, 'close');
  interruption.signal.removeEventListener('abort', stop);
  interruption.signal.throwIfAborted();
  if (code !== 0) {
    throw new Error(`\`${command} ${args.join(' ')}\` failed: ${code}`);
  }
}

// The arguments of `docker` for the containers of this run.
const COMPOSE = [
  'compose',
  '--progress=quiet',
  `--project-name=${PROJECT}`,
  `--file=${JOURNEY_DIR}compose.yml`,
];

/**
 * Starts the process that removes the containers, with their data, once this
 * one ends: it waits for its input to close. On its own, so that a second
 * Ctrl-C, on which turbo kills the task, does not leave them behind.
 */
const startCleanup = () =>
  spawn(
    'sh',
    [
      '-c',
      'cat; exec docker "$@"',
      'cleanup',
      ...COMPOSE,
      'down',
      '--volumes',
      '--timeout=0',
    ],
    { detached: true, stdio: ['pipe', 'inherit', 'inherit'] },
  );

/** The address on the host of the port `port` of the container of `service`. */
async function addressOf(service: string, port: number): Promise<string> {
  const args = [...COMPOSE, 'port', service, String(port)];
  return (await promisify(execFile)('docker', args)).stdout.trim();
}

/** `count` ports nothing listens on, different from each other. */
async function freePorts(count: number): Promise<number[]> {
  const servers = Array.from({ length: count }, () => createServer().listen(0));
  await Promise.all(servers.map((server) => once(server, 'listening')));
  const ports = servers.map((server) => (server.address() as AddressInfo).port);
  await Promise.all(servers.map((server) => once(server.close(), 'close')));
  return ports;
}

interface Server {
  name: string;
  process: ChildProcess;
  log: string;
}

const servers: Server[] = [];

/**
 * Starts the server of `script` with `env` and nothing else of the shell, and
 * waits for `url` to answer. From the folder of the journeys, which has no
 * `.env`: the API would read the one of its folder, of development.
 */
async function startServer(
  name: string,
  script: string,
  env: Record<string, string>,
  url: string,
) {
  const child = spawn(process.execPath, [script], {
    cwd: JOURNEY_DIR,
    env: { PATH: process.env.PATH, ...env, NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const server: Server = { name, process: child, log: '' };
  servers.push(server);
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8').on('data', (text) => (server.log += text));
  }

  const deadline = Date.now() + START_TIMEOUT_MS;
  while (!(await answers(url))) {
    interruption.signal.throwIfAborted();
    if (hasExited(child)) throw new Error(`The ${name} exited on its start.`);
    if (Date.now() > deadline) throw new Error(`The ${name} did not answer.`);
    await sleep(200);
  }
}

// One request that hangs does not hold the deadline, nor a Ctrl-C.
const answers = (url: string) =>
  fetch(url, {
    signal: AbortSignal.any([interruption.signal, AbortSignal.timeout(5_000)]),
  }).then(
    ({ ok }) => ok,
    () => false,
  );

const hasExited = ({ exitCode, signalCode }: ChildProcess) =>
  exitCode !== null || signalCode !== null;

/** Without waiting for the API to drain its requests: its database goes too. */
async function stopServer({ process: child }: Server) {
  if (hasExited(child)) return;
  child.kill('SIGKILL');
  await once(child, 'exit');
}

/** Starts the whole stack and runs the journeys. */
async function runJourneys(): Promise<void> {
  await run('docker', [...COMPOSE, 'up', '--wait', '--wait-timeout=120']);
  const [postgres, smtp, mailpit, rustfs] = await Promise.all([
    addressOf('postgres', 5432),
    addressOf('mailpit', 1025),
    addressOf('mailpit', 8025),
    addressOf('rustfs', 9000),
  ]);
  const [webPort, apiPort] = await freePorts(2);
  // `localhost`: in `127.0.0.1` the browser refuses the `Secure` cookies.
  const webUrl = `http://localhost:${webPort}`;
  const apiUrl = `http://127.0.0.1:${apiPort}`;

  // Every variable of apps/api/.env.example but NODE_ENV.
  const apiEnv = {
    PORT: String(apiPort),
    DATABASE_URL: `postgres://app:app@${postgres}/app`,
    SMTP_URL: `smtp://${smtp}`,
    MAIL_FROM: 'Template Nest AI <no-reply@example.com>',
    EMAIL_VERIFICATION_URL: `${webUrl}/verify-email`,
    PASSWORD_RESET_URL: `${webUrl}/reset-password`,
    ORGANIZATION_INVITATION_URL: `${webUrl}/accept-invitation`,
    ORGANIZATION_URL: `${webUrl}/organizations`,
    S3_ENDPOINT: `http://${rustfs}`,
    S3_REGION: 'us-east-1',
    S3_BUCKET: 'journey-images',
    S3_PUBLIC_URL: `http://${rustfs}/journey-images`,
    S3_FORCE_PATH_STYLE: 'true',
    S3_ACCESS_KEY_ID: 'rustfs-journey',
    S3_SECRET_ACCESS_KEY: 'rustfs-journey-secret',
    CORS_ORIGINS: '',
    OPENAPI_ENABLED: 'false',
    // The web, which sends the address of the browser.
    TRUST_PROXY: 'loopback',
  };
  // What `db:migrate:release` runs, without the `.env` of development.
  await run(process.execPath, [`${API_DIST}database/migrate.cli.js`], apiEnv);
  await run('pnpm', ['run', 'prepare:standalone']);
  await startServer('API', `${API_DIST}main.js`, apiEnv, `${apiUrl}/ready`);
  await startServer(
    'web',
    `${WEB_DIR}.next/standalone/apps/web/server.js`,
    { API_URL: apiUrl, PORT: String(webPort), HOSTNAME: 'localhost' },
    webUrl,
  );

  await run(
    'playwright',
    ['test', '-c', `${JOURNEY_DIR}playwright.config.ts`],
    {
      JOURNEY_WEB_URL: webUrl,
      JOURNEY_MAILPIT_URL: `http://${mailpit}`,
      JOURNEY_COMPOSE_PROJECT: PROJECT,
    },
  );
}

const cleanup = startCleanup();
try {
  await runJourneys();
} catch (error) {
  process.exitCode = 1;
  if (!interruption.signal.aborted) console.error(String(error));
} finally {
  await Promise.all(servers.map(stopServer));
  const cleaned = once(cleanup, 'close');
  cleanup.stdin.end();
  const [code] = await cleaned;
  if (code !== 0) {
    process.exitCode = 1;
    console.error(`The containers of the project ${PROJECT} were not removed.`);
  }
}
if (interruption.signal.aborted) {
  process.exitCode = 130;
} else if (process.exitCode) {
  for (const { name, log } of servers) {
    const end = log.trimEnd().split('\n').slice(-LOG_LINES).join('\n');
    console.error(`\nThe end of the log of the ${name}:\n${end}`);
  }
}
