import {
  ACCOUNT_DELETED_LOGIN_PATH,
  accountTabPath,
  actionRefusedPath,
  gettingStartedPath,
  invitationResentPath,
  invitationSentPath,
  LEFT_ORGANIZATION_NOTICE,
  leftOrganizationPath,
  PHOTO_REMOVED_PATH,
  PHOTO_SAVED_PATH,
  PROFILE_SAVED_PATH,
  TASK_ACTION_REFUSED_NOTICE,
  TASK_CREATED_NOTICE,
  TASK_DELETED_NOTICE,
  TASK_GONE_NOTICE,
  TASK_GONE_PATH,
  TASK_SAVED_NOTICE,
  taskActionRefusedPath,
  taskCreatedPath,
  taskDeletedPath,
  taskSavedPath,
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

/** The query of `path`, decoded. */
const queryOf = (path: string) =>
  new URLSearchParams(path.split('?').slice(1).join('?'));

const TASK_ID = '0198c0de-0000-7000-8000-0000000000b1';

describe('taskDeletedPath', () => {
  it('carries the notice and the title of the task', () => {
    expect(taskDeletedPath('Relatório')).toBe(
      `/tasks?notice=${TASK_DELETED_NOTICE}&title=Relat%C3%B3rio`,
    );
  });

  it('encodes a title that is not a plain word', () => {
    const query = queryOf(taskDeletedPath('A&B #1?'));

    expect(query.get('notice')).toBe(TASK_DELETED_NOTICE);
    expect(query.get('title')).toBe('A&B #1?');
  });
});

describe('TASK_GONE_PATH', () => {
  it('is the list, with the notice', () => {
    expect(TASK_GONE_PATH).toBe(`/tasks?notice=${TASK_GONE_NOTICE}`);
  });
});

describe('taskActionRefusedPath', () => {
  it('carries the notice and the code of the problem, to the task', () => {
    expect(taskActionRefusedPath(TASK_ID, 'email_unverified')).toBe(
      `/tasks/${TASK_ID}?notice=${TASK_ACTION_REFUSED_NOTICE}&problem=email_unverified`,
    );
  });

  it('leaves the code out without one', () => {
    expect(taskActionRefusedPath(TASK_ID, undefined)).toBe(
      `/tasks/${TASK_ID}?notice=${TASK_ACTION_REFUSED_NOTICE}`,
    );
  });

  it('encodes the id and the code', () => {
    const path = taskActionRefusedPath('a/b?c', 'x&y #1?');

    expect(path.startsWith('/tasks/a%2Fb%3Fc?')).toBe(true);
    expect(queryOf(path).get('problem')).toBe('x&y #1?');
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

describe('taskSavedPath', () => {
  it('carries the notice, with the id encoded', () => {
    expect(taskSavedPath('a/b')).toBe(
      `/tasks/a%2Fb?notice=${TASK_SAVED_NOTICE}`,
    );
  });
});

const ORGANIZATION_ID = '0198c0de-0000-7000-8000-000000000010';

describe('actionRefusedPath', () => {
  it('tells the refusal in the tab of the action', () => {
    expect(
      actionRefusedPath(
        ORGANIZATION_ID,
        'members',
        'last_owner',
        'bia@example.com',
      ),
    ).toBe(
      `/organizations/${ORGANIZATION_ID}/members?notice=action-refused&problem=last_owner&email=bia%40example.com`,
    );
  });

  it('tells a forbidden in the tab General, which every role sees', () => {
    expect(actionRefusedPath(ORGANIZATION_ID, 'invitations', 'forbidden')).toBe(
      `/organizations/${ORGANIZATION_ID}?notice=action-refused&problem=forbidden`,
    );
  });
});

describe('invitationSentPath', () => {
  it('tells the invitation in the tab Members, with the email', () => {
    expect(
      invitationSentPath(ORGANIZATION_ID, 'members', 'eva@example.com'),
    ).toBe(
      `/organizations/${ORGANIZATION_ID}/members?notice=invitation-sent&email=eva%40example.com`,
    );
  });

  it('tells the invitation in the tab Invitations, with the email', () => {
    expect(
      invitationSentPath(ORGANIZATION_ID, 'invitations', 'eva@example.com'),
    ).toBe(
      `/organizations/${ORGANIZATION_ID}/invitations?notice=invitation-sent&email=eva%40example.com`,
    );
  });
});

describe('invitationResentPath', () => {
  it('tells the invitation sent again in the tab Invitations', () => {
    expect(invitationResentPath(ORGANIZATION_ID, 'eva@example.com')).toBe(
      `/organizations/${ORGANIZATION_ID}/invitations?notice=invitation-resent&email=eva%40example.com`,
    );
  });
});

describe('accountTabPath', () => {
  it('is the account itself for the tab Profile', () => {
    expect(accountTabPath('profile')).toBe('/account');
  });

  it('is a page under the account for the other tabs, with the query', () => {
    expect(accountTabPath('security')).toBe('/account/security');
    expect(accountTabPath('danger', { notice: 'x' })).toBe(
      '/account/danger?notice=x',
    );
  });
});

describe('PROFILE_SAVED_PATH', () => {
  it('is the tab Profile, with the notice', () => {
    expect(PROFILE_SAVED_PATH).toBe('/account?notice=profile-saved');
  });
});

describe('PHOTO_SAVED_PATH and PHOTO_REMOVED_PATH', () => {
  it('are the tab Profile, with the notice', () => {
    expect(PHOTO_SAVED_PATH).toBe('/account?notice=photo-saved');
    expect(PHOTO_REMOVED_PATH).toBe('/account?notice=photo-removed');
  });
});

describe('ACCOUNT_DELETED_LOGIN_PATH', () => {
  it('is the login, with the notice', () => {
    expect(ACCOUNT_DELETED_LOGIN_PATH).toBe('/login?notice=account-deleted');
  });
});

describe('gettingStartedPath', () => {
  it('carries the step', () => {
    expect(gettingStartedPath('invitations')).toBe(
      '/getting-started?step=invitations',
    );
  });

  it('carries no step when none is given: the page goes to the first left', () => {
    expect(gettingStartedPath()).toBe('/getting-started');
  });
});
