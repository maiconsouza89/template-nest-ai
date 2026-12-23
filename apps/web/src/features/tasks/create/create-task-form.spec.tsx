import { fireEvent, render, screen, within } from '@testing-library/react';
import { createTaskAction } from './actions';
import { initialCreateState } from './create-form-state';
import { CreateTaskForm } from './create-task-form';

// The Server Action: here, only what it gives back to the form.
vi.mock('./actions', () => ({ createTaskAction: vi.fn() }));

const submit = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Criar tarefa' }));

describe('CreateTaskForm', () => {
  it('shows the due date refused under the day, the time typed kept', async () => {
    vi.mocked(createTaskAction).mockResolvedValue({
      values: { ...initialCreateState.values, title: 'A', dueTime: '09:00' },
      fieldErrors: { dueAt: 'Informe um prazo válido' },
    });
    render(<CreateTaskForm members={[]} />);
    fireEvent.change(screen.getByLabelText('Título'), {
      target: { value: 'A' },
    });
    fireEvent.change(screen.getByLabelText('Hora'), {
      target: { value: '09:00' },
    });

    submit();

    const link = await screen.findByRole('link', {
      name: 'Prazo: Informe um prazo válido',
    });
    const day = screen.getByLabelText('Prazo');
    expect(link.getAttribute('href')).toBe(`#${day.id}`);
    expect(
      document.getElementById(day.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('Informe um prazo válido');
    expect(screen.getByLabelText<HTMLInputElement>('Hora').value).toBe('09:00');
  });

  it('asks for a verified email in the alert, with the link to the account', async () => {
    vi.mocked(createTaskAction).mockResolvedValue({
      values: { ...initialCreateState.values, title: 'A' },
      formError: 'Confirme seu email para mudar as tarefas.',
      unverified: true,
    });
    render(<CreateTaskForm members={[]} />);
    fireEvent.change(screen.getByLabelText('Título'), {
      target: { value: 'A' },
    });

    submit();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(
      'Confirme seu email para mudar as tarefas.',
    );
    expect(
      within(alert)
        .getByRole('link', { name: 'Ir para a conta' })
        .getAttribute('href'),
    ).toBe('/account');
  });
});
