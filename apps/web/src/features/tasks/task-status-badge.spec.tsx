import { render, screen } from '@testing-library/react';
import { TaskStatusBadge } from './task-status-badge';

describe('TaskStatusBadge', () => {
  it.each([
    ['todo', 'A fazer', 'outline'],
    ['doing', 'Em andamento', 'secondary'],
    ['done', 'Concluída', 'default'],
  ] as const)('shows %s as %s, in its badge', (status, label, variant) => {
    render(<TaskStatusBadge status={status} />);

    const badge = screen.getByText(label);
    expect(badge.getAttribute('data-slot')).toBe('badge');
    expect(badge.getAttribute('data-variant')).toBe(variant);
  });
});
