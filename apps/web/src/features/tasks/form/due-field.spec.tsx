import { fireEvent, render, screen } from '@testing-library/react';
import { DueField } from './due-field';

/** The value the form sends of the field `name`. */
const sent = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.value;

const renderDue = (defaultValue: string | null, error?: string) =>
  render(
    <DueField
      id="due"
      dateName="dueDate"
      timeName="dueTime"
      defaultValue={defaultValue}
      error={error}
    />,
  );

describe('DueField', () => {
  it('asks for a day, with no due date', () => {
    const { container } = renderDue(null);

    expect(screen.getByLabelText('Prazo').textContent).toBe('Escolha uma data');
    expect(sent(container, 'dueDate')).toBe('');
    expect(sent(container, 'dueTime')).toBe('');
  });

  it('shows the day and the time of a due date with a time', () => {
    const { container } = renderDue('2026-12-24T12:00:00.000Z');

    expect(screen.getByLabelText('Prazo').textContent).toBe('24/12/2026');
    expect(sent(container, 'dueDate')).toBe('2026-12-24');
    expect((screen.getByLabelText('Hora') as HTMLInputElement).value).toBe(
      '09:00',
    );
  });

  it('leaves the time empty for a due date at 23:59 of Brasília', () => {
    const { container } = renderDue('2026-12-25T02:59:00.000Z');

    expect(screen.getByLabelText('Prazo').textContent).toBe('24/12/2026');
    expect(sent(container, 'dueDate')).toBe('2026-12-24');
    expect((screen.getByLabelText('Hora') as HTMLInputElement).value).toBe('');
  });

  it('keeps the time typed through the reset of the form after a refusal', () => {
    const due = (defaultValue: string | null) => (
      <form>
        <DueField
          id="due"
          dateName="dueDate"
          timeName="dueTime"
          defaultValue={defaultValue}
        />
      </form>
    );
    const { container, rerender } = render(due(null));
    const time = screen.getByLabelText('Hora') as HTMLInputElement;
    fireEvent.change(time, { target: { value: '09:00' } });

    // A time with no day: the server answers no due date, and the form resets.
    rerender(due(null));
    container.querySelector('form')!.reset();

    expect(time.value).toBe('09:00');
  });

  it('tells the time is optional', () => {
    renderDue(null);

    const time = screen.getByLabelText('Hora');
    expect(
      document.getElementById(time.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('Opcional. Sem hora, o prazo vence às 23:59.');
  });

  it('ties the error to the day', () => {
    renderDue(null, 'Informe um prazo válido');

    const day = screen.getByLabelText('Prazo');
    expect(day.id).toBe('due');
    expect(day.getAttribute('aria-invalid')).toBe('true');
    expect(
      document.getElementById(day.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('Informe um prazo válido');
  });
});
