import { render } from '@testing-library/react';
import {
  OrganizationAvatar,
  organizationInitials,
} from './organization-avatar';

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

describe('OrganizationAvatar', () => {
  it('shows the initials, hidden from assistive technology', () => {
    const { container } = render(<OrganizationAvatar name="Acme" />);

    const avatar = container.firstElementChild!;
    expect(avatar.textContent).toBe('AC');
    expect(avatar.getAttribute('aria-hidden')).toBe('true');
    expect(avatar.classList).toContain('rounded-lg');
  });
});
