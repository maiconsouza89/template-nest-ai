import { toDueAt, toDueInputs, toLocalInput } from './task-fields';

describe('toDueAt', () => {
  it('reads the date and the time as the clock of Brasília', () => {
    expect(toDueAt('2026-12-24T09:00')).toBe('2026-12-24T12:00:00.000Z');
  });

  it('reads the last hours of a day as the next day in UTC', () => {
    expect(toDueAt('2026-12-31T23:30')).toBe('2027-01-01T02:30:00.000Z');
  });

  it('reads a date of when Brasília had summer time', () => {
    expect(toDueAt('2018-12-24T09:00')).toBe('2018-12-24T11:00:00.000Z');
  });

  it('keeps the seconds a browser sends', () => {
    expect(toDueAt('2026-12-24T09:00:30')).toBe('2026-12-24T12:00:30.000Z');
  });

  it.each([
    ['empty', ''],
    ['not a date', 'amanhã'],
    ['a date with no time', '2026-12-24'],
    ['a date with a time zone', '2026-12-24T09:00Z'],
    ['a month that does not exist', '2026-13-24T09:00'],
    ['a day the month does not have', '2026-02-31T09:00'],
    ['an hour that does not exist', '2026-12-24T25:00'],
  ])('gives back undefined for %s', (_, local) => {
    expect(toDueAt(local)).toBeUndefined();
  });
});

describe('toLocalInput', () => {
  it('shows the date and the time as the clock of Brasília', () => {
    expect(toLocalInput('2026-12-24T12:00:00.000Z')).toBe('2026-12-24T09:00');
  });

  it('shows the day in Brasília of a time after midnight in UTC', () => {
    expect(toLocalInput('2027-01-01T02:30:00.000Z')).toBe('2026-12-31T23:30');
  });

  it('keeps the seconds of a date that has some', () => {
    expect(toLocalInput('2026-12-24T12:00:30.000Z')).toBe(
      '2026-12-24T09:00:30',
    );
  });

  it('gives back empty for what is not a date', () => {
    expect(toLocalInput('amanhã')).toBe('');
  });

  it.each([
    ['2026-12-24T09:00'],
    ['2026-01-01T00:00'],
    ['2018-12-24T23:59'],
    ['2026-12-24T09:00:30'],
  ])('gives back %s after a round trip', (local) => {
    expect(toLocalInput(toDueAt(local)!)).toBe(local);
  });
});

describe('toDueAt of a day and a time', () => {
  it('reads a day with no time as 23:59 of Brasília', () => {
    expect(toDueAt('2026-12-24', '')).toBe('2026-12-25T02:59:00.000Z');
  });

  it('reads the day and the time as the clock of Brasília', () => {
    expect(toDueAt('2026-12-24', '09:00')).toBe('2026-12-24T12:00:00.000Z');
  });

  it.each([
    ['no day and no time', '', ''],
    ['a time with no day', '', '09:00'],
    ['a day the month does not have', '2026-02-30', ''],
    ['a day that is not one', 'amanhã', ''],
    ['a day with a time in it', '2026-12-24T09:00', ''],
    ['a time that does not exist', '2026-12-24', '25:00'],
  ])('gives back undefined for %s', (_, date, time) => {
    expect(toDueAt(date, time)).toBeUndefined();
  });
});

describe('toDueInputs', () => {
  it('gives the day with no time for 23:59 of Brasília', () => {
    expect(toDueInputs('2026-12-25T02:59:00.000Z')).toEqual({
      date: '2026-12-24',
      time: '',
    });
  });

  it('gives the day and the time of Brasília', () => {
    expect(toDueInputs('2026-12-24T12:00:00.000Z')).toEqual({
      date: '2026-12-24',
      time: '09:00',
    });
  });

  it('gives both empty for what is not a date', () => {
    expect(toDueInputs('amanhã')).toEqual({ date: '', time: '' });
  });

  it.each([
    ['2026-12-24', ''],
    ['2026-12-24', '09:00'],
    ['2026-12-31', '23:30'],
  ])('gives back %s %s after a round trip', (date, time) => {
    expect(toDueInputs(toDueAt(date, time)!)).toEqual({ date, time });
  });
});
