import { render, screen } from '@testing-library/react';
import { type GettingStartedStep, gettingStartedPath } from '@/lib/navigation';
import { GettingStartedCardView } from './getting-started-card-view';

const ORGANIZATION_ID = '0198c0de-0000-7000-8000-000000000010';

const renderCard = (done: number, next: GettingStartedStep) =>
  render(
    <GettingStartedCardView
      done={done}
      next={next}
      organizationId={ORGANIZATION_ID}
      closeAction={async () => {}}
    />,
  );

/** The width of the fill of the bar, in % of the bar. */
const fillWidth = (container: HTMLElement) =>
  parseFloat(
    container.querySelector<HTMLElement>('[data-slot="progress-value"]')!.style
      .width,
  );

describe('GettingStartedCardView', () => {
  it.each([
    [0, 'organization', 'Falta: nomear a organização', 0],
    [1, 'invitations', 'Falta: convidar o time', 100 / 3],
    [2, 'task', 'Falta: criar a primeira tarefa', 200 / 3],
  ] as const)(
    'with %i of 3 done, links to the step %s',
    (done, next, left, width) => {
      const { container } = renderCard(done, next);

      const link = screen.getByRole('link', {
        name: 'Primeiros passos',
        description: `${done} de 3 ${left}`,
      });
      expect(link.getAttribute('href')).toBe(gettingStartedPath(next));
      expect(link.textContent).toContain(`${done} de 3`);
      expect(link.textContent).toContain(left);
      expect(fillWidth(container)).toBeCloseTo(width, 3);
    },
  );

  it('has the close button outside the link, in a form with the organization', () => {
    renderCard(1, 'invitations');

    const button = screen.getByRole('button', {
      name: 'Fechar primeiros passos',
    });
    expect(button.getAttribute('type')).toBe('submit');
    expect(button.closest('a')).toBeNull();
    const form = button.closest('form')!;
    expect(
      form.querySelector<HTMLInputElement>('input[name="organizationId"]')
        ?.value,
    ).toBe(ORGANIZATION_ID);
  });
});
