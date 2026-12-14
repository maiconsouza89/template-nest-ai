import { describe, expect, it } from 'vitest';
import { organizationInitials } from './organization-initials';

describe('organizationInitials', () => {
  it('takes the first two letters of the name', () => {
    expect(organizationInitials('Acme')).toBe('AC');
  });

  it('makes them upper case', () => {
    expect(organizationInitials('beta')).toBe('BE');
  });

  it('takes the only letter of a name of one', () => {
    expect(organizationInitials('X')).toBe('X');
  });

  it('leaves the spaces at the ends out', () => {
    expect(organizationInitials('  oficina  ')).toBe('OF');
  });

  it('keeps an emoji whole', () => {
    expect(organizationInitials('A🚀 Labs')).toBe('A🚀');
  });
});
