import { pageQuerySchema } from './pagination.js';

const ID_1 = '0198c0de-0000-7000-8000-000000000001';

describe('pageQuerySchema', () => {
  it('defaults the limit to 20 and leaves the cursor out', () => {
    expect(pageQuerySchema.parse({})).toEqual({ limit: 20 });
  });

  it('reads the limit and the cursor of a query string', () => {
    expect(pageQuerySchema.parse({ limit: '100', cursor: ID_1 })).toEqual({
      limit: 100,
      cursor: ID_1,
    });
  });

  it.each(['0', '101', '1.5', 'ten', ''])('refuses the limit "%s"', (limit) => {
    expect(pageQuerySchema.safeParse({ limit }).success).toBe(false);
  });

  it('refuses a cursor that is not an id', () => {
    expect(pageQuerySchema.safeParse({ cursor: 'abc' }).success).toBe(false);
  });
});
