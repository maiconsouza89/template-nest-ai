import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Task } from '../task';
import { updateTaskAction } from './actions';
import { valuesOf } from './edit-form-state';
import { EditTaskForm } from './edit-task-form';

// The Server Action: here, what the form sends it and what it gives back.
vi.mock('./actions', () => ({ updateTaskAction: vi.fn() }));

const BIA = {
  id: '0198c0de-0000-7000-8000-000000000003',
  email: 'bia@example.com',
  name: null,
  photoUrl: null,
};
const TASK: Task = {
  id: '0198c0de-0000-7000-8000-0000000000b1',
  title: 'Escrever o relatório',
  description: 'Para a diretoria',
  status: 'doing',
  dueAt: '2026-12-24T12:00:00.000Z',
  author: null,
  assignee: BIA,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};

const title = () => screen.getByLabelText('Título');
const save = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

describe('EditTaskForm', () => {
  beforeEach(() => {
    vi.mocked(updateTaskAction)
      .mockReset()
      .mockResolvedValue({ values: valuesOf(TASK) });
  });

  it('sends again what the task has, the assignee included, when another field changes', async () => {
    render(<EditTaskForm task={TASK} members={[BIA]} />);

    fireEvent.change(title(), {
      target: { value: 'Escrever o relatório anual' },
    });
    save();

    await waitFor(() => expect(updateTaskAction).toHaveBeenCalledOnce());
    const [, sent] = vi.mocked(updateTaskAction).mock.calls[0];
    expect(Object.fromEntries(sent)).toEqual({
      taskId: TASK.id,
      title: 'Escrever o relatório anual',
      description: 'Para a diretoria',
      status: 'doing',
      assigneeId: BIA.id,
      dueDate: '2026-12-24',
      dueTime: '09:00',
    });
  });

  it('sends no assignee, empty, when "Sem responsável" is chosen over the one of the task', async () => {
    render(<EditTaskForm task={TASK} members={[BIA]} />);

    fireEvent.click(screen.getByLabelText('Responsável'));
    const none = await screen.findByRole('option', {
      name: 'Sem responsável',
    });
    // The pointer comes first: the list takes no click without it.
    fireEvent.pointerDown(none, { pointerType: 'mouse' });
    fireEvent.click(none);
    save();

    await waitFor(() => expect(updateTaskAction).toHaveBeenCalledOnce());
    const [, sent] = vi.mocked(updateTaskAction).mock.calls[0];
    expect(sent.get('assigneeId')).toBe('');
  });

  it('stops an empty title in the browser, with the message under the field', () => {
    render(<EditTaskForm task={TASK} members={[BIA]} />);

    fireEvent.change(title(), { target: { value: '' } });
    save();

    expect(
      document.getElementById(title().getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('Informe o título da tarefa');
    expect(updateTaskAction).not.toHaveBeenCalled();
  });

  it('shows the assignee refused under its field', async () => {
    vi.mocked(updateTaskAction).mockResolvedValue({
      values: valuesOf(TASK),
      fieldErrors: { assigneeId: 'Escolha um membro da organização' },
    });
    render(<EditTaskForm task={TASK} members={[BIA]} />);

    save();

    const link = await screen.findByRole('link', {
      name: 'Responsável: Escolha um membro da organização',
    });
    const assignee = screen.getByLabelText('Responsável');
    expect(link.getAttribute('href')).toBe(`#${assignee.id}`);
    expect(
      document.getElementById(assignee.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('Escolha um membro da organização');
  });
});
