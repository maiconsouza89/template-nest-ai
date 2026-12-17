import { lastActiveText, sessionLabel, startedText } from './session';

describe('sessionLabel', () => {
  it('names the browser and the system', () => {
    expect(sessionLabel({ browser: 'Chrome', os: 'Windows' })).toBe(
      'Chrome no Windows',
    );
  });

  it.each([
    ['without a browser', { browser: null, os: 'Windows' }],
    ['without a system', { browser: 'Chrome', os: null }],
    ['without either', { browser: null, os: null }],
  ])('is an unknown device %s', (_, session) => {
    expect(sessionLabel(session)).toBe('Dispositivo desconhecido');
  });
});

describe('lastActiveText', () => {
  const now = new Date('2026-12-16T12:00:00.000Z');
  const ago = (milliseconds: number) =>
    new Date(now.getTime() - milliseconds).toISOString();
  const SECOND = 1_000;
  const MINUTE = 60 * SECOND;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  it.each([
    [0, 'Último acesso agora'],
    [59 * SECOND, 'Último acesso agora'],
    [5 * MINUTE, 'Último acesso há 5 minutos'],
    [5 * MINUTE + 59 * SECOND, 'Último acesso há 5 minutos'],
    [59 * MINUTE, 'Último acesso há 59 minutos'],
    [HOUR, 'Último acesso há 1 hora'],
    [23 * HOUR + 59 * MINUTE, 'Último acesso há 23 horas'],
    [DAY, 'Último acesso há 1 dia'],
    [6 * DAY, 'Último acesso há 6 dias'],
  ])('tells %i ms ago as "%s"', (elapsed, text) => {
    expect(lastActiveText(ago(elapsed), now)).toBe(text);
  });

  it('tells a moment after now as now', () => {
    expect(lastActiveText(ago(-5 * SECOND), now)).toBe('Último acesso agora');
  });
});

describe('startedText', () => {
  it('tells the day the session began, in Brazil', () => {
    expect(startedText('2026-12-15T12:00:00.000Z')).toBe(
      'Iniciada em 15/12/2026',
    );
    expect(startedText('2026-12-16T02:00:00.000Z')).toBe(
      'Iniciada em 15/12/2026',
    );
  });
});
