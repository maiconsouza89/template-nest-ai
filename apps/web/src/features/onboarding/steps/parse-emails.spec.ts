import { parseEmails } from './parse-emails';

const emailsOf = (count: number) =>
  Array.from({ length: count }, (_, index) => `pessoa${index + 1}@acme.com.br`);

describe('parseEmails', () => {
  it('separates by comma', () => {
    expect(parseEmails('bruno@acme.com.br, carla@acme.com.br')).toEqual({
      emails: ['bruno@acme.com.br', 'carla@acme.com.br'],
      invalid: [],
      tooMany: false,
    });
  });

  it('separates by line, the ones of a form included', () => {
    expect(
      parseEmails('bruno@acme.com.br\ncarla@acme.com.br\r\ndavi@acme.com.br')
        .emails,
    ).toEqual(['bruno@acme.com.br', 'carla@acme.com.br', 'davi@acme.com.br']);
  });

  it('separates by comma and line together', () => {
    expect(
      parseEmails('bruno@acme.com.br,\ncarla@acme.com.br, davi@acme.com.br')
        .emails,
    ).toEqual(['bruno@acme.com.br', 'carla@acme.com.br', 'davi@acme.com.br']);
  });

  it('trims each one and drops the empty ones', () => {
    expect(
      parseEmails('  bruno@acme.com.br ,, \n\n  carla@acme.com.br  ,  ').emails,
    ).toEqual(['bruno@acme.com.br', 'carla@acme.com.br']);
  });

  it('gives none for a text of separators and spaces', () => {
    expect(parseEmails(' , \n ')).toEqual({
      emails: [],
      invalid: [],
      tooMany: false,
    });
  });

  it('keeps a repeated one once, whatever its case, as first written', () => {
    expect(
      parseEmails('Bruno@Acme.com.br, carla@acme.com.br, bruno@acme.com.br')
        .emails,
    ).toEqual(['Bruno@Acme.com.br', 'carla@acme.com.br']);
  });

  it('takes 10', () => {
    expect(parseEmails(emailsOf(10).join(', ')).tooMany).toBe(false);
  });

  it('tells 11 are too many', () => {
    expect(parseEmails(emailsOf(11).join(', ')).tooMany).toBe(true);
  });

  it('counts a repeated one once toward the limit', () => {
    expect(
      parseEmails([...emailsOf(10), 'pessoa1@acme.com.br'].join(', ')).tooMany,
    ).toBe(false);
  });

  it('gives the invalid ones in the order they show', () => {
    expect(
      parseEmails('carla@, bruno@acme.com.br, davi, @acme.com.br').invalid,
    ).toEqual(['carla@', 'davi', '@acme.com.br']);
  });

  it('takes an email over the limit of the API as invalid', () => {
    const long = `${'a'.repeat(250)}@acme.com.br`;

    expect(parseEmails(long).invalid).toEqual([long]);
  });
});
