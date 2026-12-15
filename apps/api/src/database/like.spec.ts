import { containsPattern } from './like.js';

describe('containsPattern', () => {
  it('finds the text anywhere', () => {
    expect(containsPattern('relat')).toBe('%relat%');
  });

  it('escapes the characters LIKE gives a meaning to', () => {
    expect(containsPattern('100%_a\\b')).toBe('%100\\%\\_a\\\\b%');
  });
});
