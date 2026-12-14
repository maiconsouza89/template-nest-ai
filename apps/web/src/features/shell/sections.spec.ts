import { sectionOf, SECTION_TITLES } from './sections';

describe('sectionOf', () => {
  it.each([
    ['/', 'home'],
    ['/tasks', 'tasks'],
    ['/tasks/new', 'tasks'],
    ['/tasks/0198c0de-0000-7000-8000-0000000000b1', 'tasks'],
    ['/organizations', 'organization'],
    ['/organizations/new', 'organization'],
    ['/organizations/0198c0de-0000-7000-8000-000000000010', 'organization'],
    ['/account', 'account'],
  ])('puts %s in the section %s', (pathname, section) => {
    expect(sectionOf(pathname)).toBe(section);
  });

  it.each(['/health', '/taskss', '/organizationsx', '/accounts/x'])(
    'puts %s in no section',
    (pathname) => {
      expect(sectionOf(pathname)).toBeUndefined();
    },
  );

  it('names each section in pt-BR', () => {
    expect(SECTION_TITLES).toEqual({
      home: 'Início',
      tasks: 'Tarefas',
      organization: 'Organização',
      account: 'Conta',
    });
  });
});
