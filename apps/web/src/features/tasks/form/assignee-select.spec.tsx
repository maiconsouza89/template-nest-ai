import { fireEvent, render, screen } from '@testing-library/react';
import { AssigneeSelect } from './assignee-select';

const ANA = {
  id: '0198c0de-0000-7000-8000-000000000001',
  email: 'ana@example.com',
};
const BIA = {
  id: '0198c0de-0000-7000-8000-000000000003',
  email: 'bia@example.com',
};

/** The value the form sends of the field `name`. */
const sent = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.value;

/** What the trigger of the field of `label` shows as the choice. */
const shown = (label: string) =>
  screen.getByLabelText(label).querySelector('[data-slot="select-value"]')
    ?.textContent;

describe('AssigneeSelect', () => {
  it('starts with no assignee, sent empty', () => {
    const { container } = render(
      <AssigneeSelect
        name="assigneeId"
        members={[ANA, BIA]}
        defaultValue={null}
      />,
    );

    expect(shown('Responsável')).toBe('Sem responsável');
    expect(sent(container, 'assigneeId')).toBe('');
  });

  it('offers no assignee and each member, by the email', async () => {
    render(
      <AssigneeSelect
        name="assigneeId"
        members={[ANA, BIA]}
        defaultValue={null}
      />,
    );

    fireEvent.click(screen.getByLabelText('Responsável'));

    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'Sem responsável',
      'ana@example.com',
      'bia@example.com',
    ]);
    expect(
      screen
        .getByRole('option', { name: 'Sem responsável' })
        .getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('shows and sends the member chosen', () => {
    const { container } = render(
      <AssigneeSelect
        name="assigneeId"
        members={[ANA, BIA]}
        defaultValue={BIA.id}
      />,
    );

    expect(shown('Responsável')).toBe('bia@example.com');
    expect(sent(container, 'assigneeId')).toBe(BIA.id);
  });

  it('ties the error to the control', () => {
    render(
      <AssigneeSelect
        id="assignee"
        name="assigneeId"
        members={[ANA]}
        defaultValue={null}
        error="Escolha um membro da organização"
      />,
    );

    const trigger = screen.getByLabelText('Responsável');
    expect(trigger.id).toBe('assignee');
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    const error = document.getElementById(
      trigger.getAttribute('aria-describedby')!,
    );
    expect(error?.textContent).toBe('Escolha um membro da organização');
  });
});
