import { GENERIC_ERROR } from '@/lib/api/problems';
import { noticeOf, refusalOf } from './task-notice';

describe('noticeOf', () => {
  it.each([[{}], [{ notice: 'other' }], [{ notice: 'constructor' }]])(
    'tells nothing without a notice it knows: %o',
    (query) => {
      expect(noticeOf(query)).toBeNull();
    },
  );

  it('tells nothing of a notice that comes many times', () => {
    expect(noticeOf({ notice: ['a', 'b'] })).toBeNull();
  });

  it('tells the task of the title was created', () => {
    expect(
      noticeOf({ notice: 'task-created', title: 'Escrever o relatório' }),
    ).toEqual({
      text: 'Tarefa Escrever o relatório criada',
      params: ['notice', 'title'],
    });
  });

  it('tells nothing of a creation without the title', () => {
    expect(noticeOf({ notice: 'task-created' })).toBeNull();
  });

  it('tells the task was saved', () => {
    expect(noticeOf({ notice: 'task-saved' })).toEqual({
      text: 'Tarefa salva',
      params: ['notice'],
    });
  });
});

describe('refusalOf', () => {
  it('tells why the API refused, by the code of the problem', () => {
    expect(
      refusalOf({ notice: 'action-refused', problem: 'email_unverified' }),
    ).toBe('Confirme seu email para mudar as tarefas.');
  });

  it('tells the text every form shares for its code', () => {
    expect(
      refusalOf({ notice: 'action-refused', problem: 'too_many_requests' }),
    ).toBe('Muitas tentativas. Aguarde um minuto e tente de novo.');
  });

  it.each([['unknown_code'], ['constructor'], [undefined], [['a', 'b']]])(
    'tells the generic error for the code %o',
    (problem) => {
      expect(refusalOf({ notice: 'action-refused', problem })).toBe(
        GENERIC_ERROR,
      );
    },
  );

  it('tells nothing without the notice of a refusal', () => {
    expect(refusalOf({})).toBeNull();
    expect(
      refusalOf({ notice: 'other', problem: 'email_unverified' }),
    ).toBeNull();
  });
});
