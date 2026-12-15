import type { Organization } from '../organization';
import { appendPage } from './organization-pages';

const organization = (id: string): Organization => ({
  id,
  name: `Organização ${id}`,
  role: 'member',
  memberCount: 1,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
});

const [A, B, C] = ['a', 'b', 'c'].map(organization);

describe('appendPage', () => {
  it('puts the organizations of the page below the ones in sight', () => {
    expect(appendPage([A, B], [C])).toEqual([A, B, C]);
  });

  it('leaves out an organization already in sight', () => {
    expect(
      appendPage([A, B], [{ ...B, name: 'Renomeada' }, C]).map(({ id }) => id),
    ).toEqual(['a', 'b', 'c']);
    expect(appendPage([A, B], [B, C])[1]).toBe(B);
  });

  it('keeps the organizations in sight with an empty page', () => {
    expect(appendPage([A], [])).toEqual([A]);
  });
});
