import { render, screen, within } from '@testing-library/react';
import type { GettingStartedStep } from '@/lib/navigation';
import { GettingStartedSteps } from './getting-started-steps';

const items = (current: GettingStartedStep) => {
  render(<GettingStartedSteps current={current} />);
  return within(
    screen.getByRole('list', { name: 'Etapas dos primeiros passos' }),
  ).getAllByRole('listitem');
};

describe('GettingStartedSteps', () => {
  it('in the step Organização, has only "Email confirmado" done', () => {
    const steps = items('organization');

    // The marker of a step to do has its number; a done one, a check.
    expect(steps.map((step) => step.textContent)).toEqual([
      'Email confirmado, feita',
      '2Organização',
      '3Convites',
      '4Primeira tarefa',
    ]);
    expect(steps.map((step) => step.getAttribute('aria-current'))).toEqual([
      null,
      'step',
      null,
      null,
    ]);
  });

  it('in the step Convites, has the ones before it done', () => {
    const steps = items('invitations');

    expect(steps.map((step) => step.textContent)).toEqual([
      'Email confirmado, feita',
      'Organização, feita',
      '3Convites',
      '4Primeira tarefa',
    ]);
    expect(steps.map((step) => step.getAttribute('aria-current'))).toEqual([
      null,
      null,
      'step',
      null,
    ]);
  });

  it('in the step Primeira tarefa, has the ones before it done, by their place', () => {
    const steps = items('task');

    expect(steps.map((step) => step.textContent)).toEqual([
      'Email confirmado, feita',
      'Organização, feita',
      'Convites, feita',
      '4Primeira tarefa',
    ]);
    expect(steps[3].getAttribute('aria-current')).toBe('step');
  });

  it('hides the markers from screen readers, which read the names', () => {
    const [, organization] = items('organization');

    // The line from the step before is also hidden, and empty.
    const marker = organization.querySelector(
      '[aria-hidden="true"]:not(:empty)',
    );
    expect(marker?.getAttribute('aria-hidden')).toBe('true');
    expect(marker?.textContent).toBe('2');
  });
});
