import { fireEvent, render, screen } from '@testing-library/react';
import { StatusSelect } from './status-select';

/** What the trigger of the field of `label` shows as the choice. */
const shown = (label: string) =>
  screen.getByLabelText(label).querySelector('[data-slot="select-value"]')
    ?.textContent;

describe('StatusSelect', () => {
  it('shows and sends the status given', () => {
    const { container } = render(
      <StatusSelect name="status" defaultValue="doing" />,
    );

    expect(shown('Status')).toBe('Em andamento');
    expect(
      container.querySelector<HTMLInputElement>('input[name="status"]')?.value,
    ).toBe('doing');
  });

  it('offers each status, in the order of the work', async () => {
    render(<StatusSelect name="status" defaultValue="todo" />);

    fireEvent.click(screen.getByLabelText('Status'));

    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'A fazer',
      'Em andamento',
      'Concluída',
    ]);
  });

  it('ties the error to the control', () => {
    render(<StatusSelect name="status" defaultValue="todo" error="Inválido" />);

    const trigger = screen.getByLabelText('Status');
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(
      document.getElementById(trigger.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('Inválido');
  });
});
