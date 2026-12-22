import { closedOrganizationsOf, withClosedOrganization } from './cookie';

const id = (n: number) =>
  `0198c0de-0000-7000-8000-${n.toString().padStart(12, '0')}`;

describe('closedOrganizationsOf', () => {
  it('gives none without a cookie or with an empty one', () => {
    expect(closedOrganizationsOf(undefined)).toEqual([]);
    expect(closedOrganizationsOf('')).toEqual([]);
  });

  it('gives the ids of the value, separated by dots', () => {
    expect(closedOrganizationsOf(id(1))).toEqual([id(1)]);
    expect(closedOrganizationsOf(`${id(1)}.${id(2)}.${id(3)}`)).toEqual([
      id(1),
      id(2),
      id(3),
    ]);
  });

  it('drops what is not an id, and the repeated ones', () => {
    expect(
      closedOrganizationsOf(`${id(1)}.not-an-id..${id(2)}.${id(1)}`),
    ).toEqual([id(1), id(2)]);
  });
});

describe('withClosedOrganization', () => {
  it('starts the value with the id', () => {
    expect(withClosedOrganization(undefined, id(1))).toBe(id(1));
  });

  it('puts the id at the end', () => {
    expect(withClosedOrganization(`${id(1)}.${id(2)}`, id(3))).toBe(
      `${id(1)}.${id(2)}.${id(3)}`,
    );
  });

  it('does not repeat an id: the repeated one goes to the end', () => {
    expect(withClosedOrganization(`${id(1)}.${id(2)}`, id(1))).toBe(
      `${id(2)}.${id(1)}`,
    );
  });

  it('drops what is not an id', () => {
    expect(withClosedOrganization(`junk.${id(1)}`, id(2))).toBe(
      `${id(1)}.${id(2)}`,
    );
  });

  it('keeps the last 50', () => {
    const fifty = Array.from({ length: 50 }, (_, n) => id(n + 1)).join('.');

    const value = withClosedOrganization(fifty, id(51));

    expect(closedOrganizationsOf(value)).toEqual(
      Array.from({ length: 50 }, (_, n) => id(n + 2)),
    );
  });
});
