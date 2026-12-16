import type { SessionRecord, SessionService } from '@nestjs/authentication';
import { CurrentSessionError, SessionNotFoundError } from './account.errors.js';
import { AccountSessionsService } from './account-sessions.service.js';

const USER_ID = 'user-1';

const session = (id: string, lastActiveAt: string): SessionRecord => ({
  id,
  userId: USER_ID,
  createdAt: new Date('2026-12-01T00:00:00Z'),
  expiresAt: new Date('2026-12-08T00:00:00Z'),
  lastActiveAt: new Date(lastActiveAt),
});

function setup(live: SessionRecord[] = []) {
  const sessions = {
    list: vi.fn().mockResolvedValue(live),
    revoke: vi.fn().mockResolvedValue(true),
    revokeAll: vi.fn().mockResolvedValue(undefined),
  };
  return {
    sessions,
    service: new AccountSessionsService(sessions as unknown as SessionService),
  };
}

describe('AccountSessionsService', () => {
  describe('list', () => {
    it('puts the session of the request first, then the others from the latest activity', async () => {
      // Out of order: neither the order of the store nor that of activity.
      const live = [
        session('older', '2026-12-16T10:00:00Z'),
        session('current', '2026-12-16T09:00:00Z'),
        session('latest', '2026-12-16T12:00:00Z'),
        session('middle', '2026-12-16T11:00:00Z'),
      ];
      const { service, sessions } = setup(live);

      const listed = await service.list(USER_ID, 'current');

      expect(live.map(({ id }) => id)).toEqual([
        'older',
        'current',
        'latest',
        'middle',
      ]);
      expect(listed.map(({ id }) => id)).toEqual([
        'current',
        'latest',
        'middle',
        'older',
      ]);
      expect(sessions.list).toHaveBeenCalledWith(USER_ID);
    });
  });

  describe('end', () => {
    it('ends a session of the account', async () => {
      const { service, sessions } = setup();

      await service.end(USER_ID, 'current', 'other');

      expect(sessions.revoke).toHaveBeenCalledWith('other', {
        userId: USER_ID,
      });
    });

    it('refuses the session of the request without ending it', async () => {
      const { service, sessions } = setup();

      await expect(service.end(USER_ID, 'current', 'current')).rejects.toThrow(
        CurrentSessionError,
      );
      expect(sessions.revoke).not.toHaveBeenCalled();
    });

    it('answers SessionNotFoundError when the package ends none', async () => {
      const { service, sessions } = setup();
      sessions.revoke.mockResolvedValue(false);

      await expect(service.end(USER_ID, 'current', 'other')).rejects.toThrow(
        SessionNotFoundError,
      );
    });
  });

  it('endOthers keeps the session of the request', async () => {
    const { service, sessions } = setup();

    await service.endOthers(USER_ID, 'current');

    expect(sessions.revokeAll).toHaveBeenCalledWith(USER_ID, {
      except: 'current',
    });
  });
});
