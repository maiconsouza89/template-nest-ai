import { formatHours } from './format-hours.js';

describe('formatHours', () => {
  it.each([
    [1, '1 hora'],
    [2, '2 horas'],
    [24, '24 horas'],
  ])('writes %i as "%s"', (hours, text) => {
    expect(formatHours(hours)).toBe(text);
  });
});
