import { describe, expect, it } from 'vitest';
import { matchesText, paletteItems } from './palette-items';

const labels = (items: { label: string }[]) => items.map(({ label }) => label);
const THEMES = ['Tema: Claro', 'Tema: Escuro', 'Tema: Sistema'];

describe('paletteItems', () => {
  it('gives who may invite every page and action of the organization', () => {
    const { goTo, actions } = paletteItems({
      organizationId: 'org 1',
      canInvite: true,
    });

    expect(labels(goTo)).toEqual([
      'Início',
      'Tarefas',
      'Membros',
      'Convites',
      'Conta',
    ]);
    expect(labels(actions)).toEqual([
      'Nova tarefa',
      'Convidar pessoa',
      'Trocar de organização…',
      ...THEMES,
    ]);
    expect(goTo.map(({ target }) => target)).toEqual([
      { kind: 'page', href: '/' },
      { kind: 'page', href: '/tasks' },
      { kind: 'page', href: '/organizations/org%201/members' },
      { kind: 'page', href: '/organizations/org%201/invitations' },
      { kind: 'page', href: '/account' },
    ]);
    expect(actions.map(({ target }) => target)).toEqual([
      { kind: 'page', href: '/tasks/new' },
      { kind: 'page', href: '/organizations/org%201/invitations' },
      { kind: 'organizations' },
      { kind: 'theme', theme: 'light' },
      { kind: 'theme', theme: 'dark' },
      { kind: 'theme', theme: 'system' },
    ]);
    expect(actions[0].shortcut).toBe('C');
  });

  it('leaves the invitations out for who may not invite', () => {
    const { goTo, actions } = paletteItems({
      organizationId: 'org',
      canInvite: false,
    });

    expect(labels(goTo)).toEqual(['Início', 'Tarefas', 'Membros', 'Conta']);
    expect(labels(actions)).toEqual([
      'Nova tarefa',
      'Trocar de organização…',
      ...THEMES,
    ]);
  });

  it('without an organization, only the home, the account and the themes', () => {
    const { goTo, actions } = paletteItems({ canInvite: true });

    expect(labels(goTo)).toEqual(['Início', 'Conta']);
    expect(labels(actions)).toEqual(THEMES);
  });
});

describe('matchesText', () => {
  const all = paletteItems({ organizationId: 'org', canInvite: true });
  const found = (text: string) =>
    labels([...all.goTo, ...all.actions]).filter((label) =>
      matchesText(label, text),
    );

  it('finds with no regard to accents', () => {
    expect(found('inicio')).toEqual(['Início']);
  });

  it('finds with no regard to case', () => {
    expect(found('TEMA')).toEqual(THEMES);
  });

  it('finds a part of the label, the text trimmed', () => {
    expect(found('  organiz ')).toEqual(['Trocar de organização…']);
  });

  it('finds nothing for a text in no label', () => {
    expect(found('contr')).toEqual([]);
  });

  it('finds every label with no text', () => {
    expect(found('')).toHaveLength(11);
  });
});
