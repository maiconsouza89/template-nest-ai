import { personInitials } from './person-initials';

describe('personInitials', () => {
  it('CA-27 (005-conta-redesign): draws "AN", "AS", "AS" and "BI" for Ana, Ana Souza, Ana Maria Souza and bia@example.com without a name', () => {
    const avatars = [
      { name: 'Ana', email: 'ana@example.com' },
      { name: 'Ana Souza', email: 'ana@example.com' },
      { name: 'Ana Maria Souza', email: 'ana@example.com' },
      { name: null, email: 'bia@example.com' },
    ].map(personInitials);

    expect(avatars).toEqual(['AN', 'AS', 'AS', 'BI']);
  });

  it('leaves the spaces at the ends and between the words out', () => {
    expect(personInitials({ name: '  ana   souza  ', email: 'x@y.z' })).toBe(
      'AS',
    );
  });

  it('takes the only letter of a name of one', () => {
    expect(personInitials({ name: 'X', email: 'xavier@example.com' })).toBe(
      'X',
    );
  });

  it('keeps an emoji whole', () => {
    expect(personInitials({ name: '🚀na', email: 'x@y.z' })).toBe('🚀N');
    expect(personInitials({ name: 'Ana 🚀', email: 'x@y.z' })).toBe('A🚀');
  });

  it('takes the first two letters of the email of a person without a name', () => {
    expect(personInitials({ name: null, email: 'ana.souza@example.com' })).toBe(
      'AN',
    );
  });

  it('takes the first two characters of an email of two letters', () => {
    expect(personInitials({ name: null, email: 'ab@example.com' })).toBe('AB');
  });
});
