import { GenericContainer, Wait } from 'testcontainers';
import type { TestProject } from 'vitest/node';
import {
  TEST_ACCESS_KEY,
  TEST_BUCKET,
  TEST_SECRET_KEY,
} from './test-storage.js';

declare module 'vitest' {
  export interface ProvidedContext {
    /** The S3 endpoint of the container, as `http://<host>:<port>`. */
    s3Endpoint: string;
  }
}

// The version of docker-compose.yml.
const IMAGE = 'rustfs/rustfs:1.0.7';
const S3_PORT = 9000;

// Anyone may read an object; nobody but the app lists or writes.
const READ_ONLY_POLICY = JSON.stringify({
  Version: '2012-10-17',
  Statement: [
    {
      Effect: 'Allow',
      Principal: '*',
      Action: ['s3:GetObject'],
      Resource: [`arn:aws:s3:::${TEST_BUCKET}/*`],
    },
  ],
});

// The server answers within a second or two. Now and then, with the
// machine busy, a container never answers on its mapped port: the cause is
// unknown, and the next container does. A start that fails is tried again,
// with a short wait, rather than failing the whole run.
const START_ATTEMPTS = 3;
const START_TIMEOUT_MS = 30_000;

async function startContainer() {
  for (let attempt = 1; ; attempt++) {
    try {
      // A start that fails stops its own container.
      return await new GenericContainer(IMAGE)
        .withExposedPorts(S3_PORT)
        .withEnvironment({
          RUSTFS_ACCESS_KEY: TEST_ACCESS_KEY,
          RUSTFS_SECRET_KEY: TEST_SECRET_KEY,
          RUSTFS_CONSOLE_ENABLE: 'false',
        })
        // With the default log level the server prints almost nothing.
        .withWaitStrategy(Wait.forHttp('/health/ready', S3_PORT))
        .withStartupTimeout(START_TIMEOUT_MS)
        .start();
    } catch (error) {
      if (attempt === START_ATTEMPTS) throw error;
      console.warn(
        `RustFS did not start (attempt ${attempt} of ${START_ATTEMPTS}); trying again.`,
        error,
      );
    }
  }
}

/**
 * Runs once per project in a test run: starts RustFS in a container, creates
 * the public bucket of the images, with the policy of the bucket of
 * docker-compose.yml, and provides the endpoint (`testStorageConfig`).
 */
export default async function startRustfs(project: TestProject) {
  const container = await startContainer();
  try {
    const setup = await container.exec(
      [
        'sh',
        '-ec',
        `rc bucket create local/${TEST_BUCKET} --ignore-existing
printf '%s' "$POLICY" > /tmp/policy.json
rc bucket anonymous set-json /tmp/policy.json local/${TEST_BUCKET}`,
      ],
      {
        env: {
          RC_HOST_local: `http://${TEST_ACCESS_KEY}:${TEST_SECRET_KEY}@127.0.0.1:${S3_PORT}`,
          POLICY: READ_ONLY_POLICY,
        },
      },
    );
    if (setup.exitCode !== 0) {
      throw new Error(`Bucket setup failed:\n${setup.output}`);
    }
    project.provide(
      's3Endpoint',
      `http://${container.getHost()}:${container.getMappedPort(S3_PORT)}`,
    );
  } catch (error) {
    // No teardown is registered yet for a setup that fails.
    await container.stop();
    throw error;
  }

  return async () => {
    await container.stop();
  };
}
