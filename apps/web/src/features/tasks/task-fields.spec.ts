import { toDueAt, toDueInputs } from './task-fields';

describe('toDueAt of a day and a time', () => {
  it('reads a day with no time as 23:59 of Brasília', () => {
    expect(toDueAt('2026-12-24', '')).toBe('2026-12-25T02:59:00.000Z');
  });

  it('reads the day and the time as the clock of Brasília', () => {
    expect(toDueAt('2026-12-24', '09:00')).toBe('2026-12-24T12:00:00.000Z');
  });

  it('reads the last hours of a day as the next day in UTC', () => {
    expect(toDueAt('2026-12-31', '23:30')).toBe('2027-01-01T02:30:00.000Z');
  });

  it('reads a day of when Brasília had summer time', () => {
    expect(toDueAt('2018-12-24', '09:00')).toBe('2018-12-24T11:00:00.000Z');
  });

  it('keeps the seconds a browser sends', () => {
    expect(toDueAt('2026-12-24', '09:00:30')).toBe('2026-12-24T12:00:30.000Z');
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

  it('keeps the seconds of a due date that has some', () => {
    expect(toDueInputs('2026-12-24T12:00:30.000Z')).toEqual({
      date: '2026-12-24',
      time: '09:00:30',
    });
    expect(toDueInputs('2026-12-25T02:59:30.000Z')).toEqual({
      date: '2026-12-24',
      time: '23:59:30',
    });
  });

  it('gives both empty for what is not a date', () => {
    expect(toDueInputs('amanhã')).toEqual({ date: '', time: '' });
  });

  it.each([
    ['2026-12-24', ''],
    ['2026-12-24', '09:00'],
    ['2026-12-31', '23:30'],
    ['2026-12-24', '09:00:30'],
  ])('gives back %s %s after a round trip', (date, time) => {
    expect(toDueInputs(toDueAt(date, time)!)).toEqual({ date, time });
  });
});
