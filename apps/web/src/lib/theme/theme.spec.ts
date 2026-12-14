import { applyTheme, readTheme } from './theme';

describe('readTheme', () => {
  it('reads the light and the dark themes', () => {
    expect(readTheme('light')).toBe('light');
    expect(readTheme('dark')).toBe('dark');
  });

  it('is the system theme without a stored value', () => {
    expect(readTheme(null)).toBe('system');
  });

  it('is the system theme with any other value', () => {
    expect(readTheme('system')).toBe('system');
    expect(readTheme('Dark')).toBe('system');
    expect(readTheme('')).toBe('system');
  });
});

describe('applyTheme', () => {
  const classesAfter = (
    before: string[],
    theme: Parameters<typeof applyTheme>[0],
  ) => {
    const element = { classList: new Set(before) };
    const classList = {
      add: (name: string) => element.classList.add(name),
      remove: (...names: string[]) =>
        names.forEach((name) => element.classList.delete(name)),
    };
    applyTheme(theme, classList);
    return [...element.classList];
  };

  it('puts the class of the light and the dark themes', () => {
    expect(classesAfter(['font'], 'light')).toEqual(['font', 'light']);
    expect(classesAfter(['font', 'light'], 'dark')).toEqual(['font', 'dark']);
  });

  it('takes both classes out for the system theme', () => {
    expect(classesAfter(['font', 'dark'], 'system')).toEqual(['font']);
    expect(classesAfter(['light', 'font'], 'system')).toEqual(['font']);
  });
});
