import { describe, expect, it } from 'vitest';
import { switchDestination } from './switch-destination';

describe('switchDestination', () => {
  it('keeps the list of the tasks, without a query', () => {
    expect(switchDestination('/tasks', new URLSearchParams())).toBe('/tasks');
  });

  it('keeps the status of the list', () => {
    expect(
      switchDestination('/tasks', new URLSearchParams('status=doing')),
    ).toBe('/tasks?status=doing');
  });

  it('leaves the page of the list out: its cursor is of the other organization', () => {
    expect(
      switchDestination(
        '/tasks',
        new URLSearchParams('status=doing&cursor=0198c0de-0000-7000'),
      ),
    ).toBe('/tasks?status=doing');
  });

  it('leaves a status repeated out, as the list does', () => {
    expect(
      switchDestination(
        '/tasks',
        new URLSearchParams('status=todo&status=doing'),
      ),
    ).toBe('/tasks');
  });

  it('goes from the page of a task to the list', () => {
    expect(
      switchDestination('/tasks/0198c0de-0000-7000', new URLSearchParams()),
    ).toBe('/tasks');
  });

  it('goes from the page of a new task to the list', () => {
    expect(
      switchDestination('/tasks/new', new URLSearchParams('status=doing')),
    ).toBe('/tasks');
  });

  it('stays in a page outside the tasks', () => {
    expect(
      switchDestination('/organizations/0198c0de', new URLSearchParams()),
    ).toBeUndefined();
    expect(switchDestination('/', new URLSearchParams())).toBeUndefined();
    expect(switchDestination('/tasksx', new URLSearchParams())).toBeUndefined();
  });
});
