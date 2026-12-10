import {
  LEFT_ORGANIZATION_NOTICE,
  leftOrganizationPath,
  TASK_CREATED_NOTICE,
  taskCreatedPath,
} from './navigation';

describe('leftOrganizationPath', () => {
  it('carries the notice and the name of the organization', () => {
    expect(leftOrganizationPath('Acme')).toBe(
      `/organizations?notice=${LEFT_ORGANIZATION_NOTICE}&name=Acme`,
    );
  });

  it('encodes a name that is not a plain word', () => {
    const query = new URLSearchParams(
      leftOrganizationPath('A&B #1?').split('?').slice(1).join('?'),
    );

    expect(query.get('notice')).toBe(LEFT_ORGANIZATION_NOTICE);
    expect(query.get('name')).toBe('A&B #1?');
  });
});

describe('taskCreatedPath', () => {
  it('carries the notice and the title of the task', () => {
    expect(taskCreatedPath('0198c0de', 'Relatório')).toBe(
      `/tasks/0198c0de?notice=${TASK_CREATED_NOTICE}&title=Relat%C3%B3rio`,
    );
  });

  it('encodes a title that is not a plain word', () => {
    const query = new URLSearchParams(
      taskCreatedPath('0198c0de', 'A&B #1?').split('?').slice(1).join('?'),
    );

    expect(query.get('notice')).toBe(TASK_CREATED_NOTICE);
    expect(query.get('title')).toBe('A&B #1?');
  });
});
