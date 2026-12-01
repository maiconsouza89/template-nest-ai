import { createAppLogger } from './app-logger.js';

function capture(
  nodeEnv: string,
  log: (logger: ReturnType<typeof createAppLogger>) => void,
) {
  const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  try {
    log(createAppLogger(nodeEnv));
    return write.mock.calls.map(([chunk]) => String(chunk)).join('');
  } finally {
    write.mockRestore();
  }
}

describe('createAppLogger', () => {
  it('writes a JSON line in production, with the params at the top level', () => {
    const output = capture('production', (logger) =>
      logger.log('Payment captured', { orderId: 'o1', amount: 10 }, 'Orders'),
    );

    expect(JSON.parse(output)).toMatchObject({
      level: 'log',
      message: 'Payment captured',
      context: 'Orders',
      orderId: 'o1',
      amount: 10,
    });
  });

  it('writes readable text outside production', () => {
    const output = capture('development', (logger) =>
      logger.log('Payment captured', { orderId: 'o1' }, 'Orders'),
    );

    expect(output).toContain('[Orders]');
    expect(output).toContain('Payment captured');
  });

  it('masks passwords, credentials in headers and tokens', () => {
    const output = capture('production', (logger) =>
      logger.log(
        'Signing in',
        {
          password: 'secret-1',
          headers: {
            Authorization: 'Bearer secret-2',
            cookie: 'session=secret-6',
            'Set-Cookie': ['session=secret-7'],
          },
          secret: 'secret-8',
          body: { accessToken: 'secret-3', refreshToken: 'secret-4' },
          token: 'secret-5',
          user: { passwordHash: 'secret-9' },
        },
        'Auth',
      ),
    );

    expect(output.match(/\[REDACTED\]/g)).toHaveLength(9);
    expect(output).not.toContain('secret-');
  });
});
