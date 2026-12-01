import { withDeadline } from './deadline.js';

describe('withDeadline', () => {
  it('returns what the work returns', async () => {
    await expect(withDeadline('work', 1_000, async () => 42)).resolves.toBe(42);
  });

  it('fails when the work never settles', async () => {
    const never = () => new Promise<void>(() => {});

    await expect(withDeadline('the model', 20, never)).rejects.toThrow(
      'the model did not finish in 0.02 s',
    );
  });
});
