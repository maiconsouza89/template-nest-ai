import { GENERIC_ERROR, problemMessage } from '@/lib/api/problems';
import { problem } from '../../../test/problem';
import type { TaskFormValues } from './task-fields';
import { refusedState, TASK_PROBLEMS } from './task-problems';

describe('TASK_PROBLEMS', () => {
  it.each([
    ['task_title_taken', 'Já existe uma tarefa com este título na organização'],
    ['task_not_found', 'A tarefa não existe mais.'],
    ['assignee_not_member', 'Escolha um membro da organização'],
    ['email_unverified', 'Confirme seu email para mudar as tarefas.'],
    [
      'too_many_requests',
      'Muitas tentativas. Aguarde um minuto e tente de novo.',
    ],
    ['organization_not_found', GENERIC_ERROR],
  ])('tells the problem %s in pt-BR', (code, message) => {
    expect(problemMessage(problem(code), TASK_PROBLEMS)).toBe(message);
  });

  it('tells the generic error when the API does not answer', () => {
    expect(problemMessage(undefined, TASK_PROBLEMS)).toBe(GENERIC_ERROR);
  });
});

describe('refusedState', () => {
  const values: TaskFormValues = {
    title: 'Escrever o relatório',
    description: 'Para a diretoria',
    status: 'doing',
    assigneeId: '',
    dueDate: '2026-12-24',
    dueTime: '09:00',
  };

  it('tells the title taken under its field', () => {
    expect(refusedState(problem('task_title_taken'), values)).toEqual({
      values,
      fieldErrors: {
        title: 'Já existe uma tarefa com este título na organização',
      },
    });
  });

  it('tells the assignee that is not a member under its field', () => {
    const sent = {
      ...values,
      assigneeId: '0198c0de-0000-7000-8000-0000000000ee',
    };

    expect(refusedState(problem('assignee_not_member'), sent)).toEqual({
      values: sent,
      fieldErrors: { assigneeId: 'Escolha um membro da organização' },
    });
  });

  it('gives the errors of the fields of a validation_error', () => {
    const refused = problem('validation_error', [
      { path: 'title', message: 'Too big' },
      { path: 'dueAt', message: 'Invalid' },
    ]);

    expect(refusedState(refused, values)).toEqual({
      values,
      fieldErrors: {
        title: 'Use um título de 1 a 200 caracteres',
        dueAt: 'Informe um prazo válido',
      },
    });
  });

  it('asks for a verified email, with the link to the account', () => {
    expect(refusedState(problem('email_unverified'), values)).toEqual({
      values,
      formError: 'Confirme seu email para mudar as tarefas.',
      unverified: true,
    });
  });

  it('tells the other problems in the form', () => {
    expect(refusedState(problem('task_not_found'), values)).toEqual({
      values,
      formError: 'A tarefa não existe mais.',
    });
  });

  it('tells the generic error when the API does not answer', () => {
    expect(refusedState(undefined, values)).toEqual({
      values,
      formError: GENERIC_ERROR,
    });
  });
});
