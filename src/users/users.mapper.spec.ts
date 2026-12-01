import { toUserResponse } from './users.mapper.js';
import type { User } from './users.table.js';

describe('toUserResponse', () => {
  it('lists the public fields and nothing else', () => {
    const row: User = {
      id: '0198c0de-0000-7000-8000-000000000000',
      email: 'ana@example.com',
      passwordHash: 'hash',
      emailVerified: true,
      role: 'admin',
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-02T00:00:00Z'),
    };
    const { passwordHash: _passwordHash, ...expected } = row;

    // A whole row, to show that a field the mapper does not name stays out.
    expect(toUserResponse(row)).toEqual(expected);
  });
});
