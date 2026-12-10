import { GENERIC_ERROR, problemMessage } from '@/lib/api/problems';
import { problem } from '../../../test/problem';
import { TASK_PROBLEMS } from './task-problems';

describe('TASK_PROBLEMS', () => {
  it.each([
    ['task_title_taken', 'Já existe uma tarefa com este título na organização'],
    ['task_not_found', 'A tarefa não existe mais.'],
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
