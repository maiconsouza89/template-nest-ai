import { render, screen } from '@testing-library/react';
import { TaskStepForm } from './task-step-form';

vi.mock('./actions', () => ({ taskStepAction: vi.fn() }));

describe('TaskStepForm', () => {
  // Links, and not buttons of the form: they create no task.
  it.each([
    [
      'CA-64 (007-layout-moderno): "Pular por agora" leads to the tasks',
      'Pular por agora',
      '/tasks',
    ],
    [
      '"Voltar" leads to the step Convites',
      'Voltar',
      '/getting-started?step=invitations',
    ],
  ])('%s', (_, name, href) => {
    render(<TaskStepForm />);

    expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
  });
});
