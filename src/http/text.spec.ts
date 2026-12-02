import { z } from 'zod';
import { text } from './text.js';

describe('text', () => {
  it('keeps the rules of the schema it wraps', () => {
    const schema = text(z.string().max(3));

    expect(schema.parse('abc')).toBe('abc');
    expect(schema.safeParse('abcd').success).toBe(false);
  });

  it('refuses a NUL character, which PostgreSQL cannot store', () => {
    const result = text(z.string()).safeParse('a\u0000b');

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('expected no NUL character');
  });
});
