import { createSingleFlight } from './single-flight';

const TTL_MS = 30_000;

/** A task the test ends when it wants, and how many times it ran. */
function deferredTask() {
  const { promise, resolve, reject } = Promise.withResolvers<string>();
  return { task: vi.fn(() => promise), resolve, reject };
}

describe('the single flight', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs one task for the calls that arrive together, with one result', async () => {
    const flights = createSingleFlight<string>(TTL_MS);
    const { task, resolve } = deferredTask();

    const first = flights.run('token', task);
    const second = flights.run('token', task);
    resolve('pair');

    expect(await first).toBe('pair');
    expect(await second).toBe('pair');
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('gives the result to the calls that arrive within the window', async () => {
    const flights = createSingleFlight<string>(TTL_MS);
    const task = vi.fn(() => Promise.resolve('pair'));
    await flights.run('token', task);

    await vi.advanceTimersByTimeAsync(TTL_MS - 1);

    expect(await flights.run('token', task)).toBe('pair');
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('forgets the result after the window', async () => {
    const flights = createSingleFlight<string>(TTL_MS);
    const task = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('pair')
      .mockResolvedValueOnce('another pair');
    await flights.run('token', task);

    await vi.advanceTimersByTimeAsync(TTL_MS);

    expect(await flights.run('token', task)).toBe('another pair');
    expect(task).toHaveBeenCalledTimes(2);
  });

  it('counts the window from the end of the task, not from its start', async () => {
    const flights = createSingleFlight<string>(TTL_MS);
    const { task, resolve } = deferredTask();
    const first = flights.run('token', task);

    await vi.advanceTimersByTimeAsync(TTL_MS);
    resolve('pair');
    await first;
    await vi.advanceTimersByTimeAsync(TTL_MS - 1);

    expect(await flights.run('token', task)).toBe('pair');
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('fails every call that waited, and does not keep the failure', async () => {
    const flights = createSingleFlight<string>(TTL_MS);
    const failing = deferredTask();
    const first = flights.run('token', failing.task);
    const second = flights.run('token', failing.task);
    const failure = new Error('The API did not answer.');

    failing.reject(failure);

    await expect(first).rejects.toBe(failure);
    await expect(second).rejects.toBe(failure);
    expect(failing.task).toHaveBeenCalledTimes(1);

    const task = vi.fn(() => Promise.resolve('pair'));

    expect(await flights.run('token', task)).toBe('pair');
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('does not mix the tokens', async () => {
    const flights = createSingleFlight<string>(TTL_MS);
    const ofAna = vi.fn(() => Promise.resolve('pair of ana'));
    const ofBia = vi.fn(() => Promise.resolve('pair of bia'));

    const results = await Promise.all([
      flights.run('token of ana', ofAna),
      flights.run('token of bia', ofBia),
    ]);

    expect(results).toEqual(['pair of ana', 'pair of bia']);
    expect(ofAna).toHaveBeenCalledTimes(1);
    expect(ofBia).toHaveBeenCalledTimes(1);
  });
});
