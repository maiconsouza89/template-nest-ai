import { Test } from '@nestjs/testing';
import { OrganizationNotFoundError } from '../organizations/organizations.errors.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { TaskNotFoundError } from './tasks.errors.js';
import { TasksRepository, type TaskWithPeople } from './tasks.repository.js';
import { TasksService } from './tasks.service.js';

// `@Transactional()` needs the plugin of a database module; the transaction
// itself is tested in the integration tests.
vi.mock('@nestjs-cls/transactional', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nestjs-cls/transactional')>()),
  Transactional: () => () => {},
}));

const ORGANIZATION_ID = '0198c0de-0000-7000-8000-000000000000';
const USER_ID = '0198c0de-0000-7000-8000-000000000002';
const ASSIGNEE_ID = '0198c0de-0000-7000-8000-000000000003';
const task: TaskWithPeople = {
  id: '0198c0de-0000-7000-8000-000000000001',
  organizationId: ORGANIZATION_ID,
  author: {
    id: USER_ID,
    email: 'ana@example.com',
    name: 'Ana Souza',
    photoKey: null,
  },
  assignee: null,
  title: 'Write the report',
  description: null,
  status: 'todo',
  dueAt: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('TasksService', () => {
  const organizations = {
    membership: vi.fn<OrganizationsService['membership']>(),
  };
  const repository = {
    create: vi.fn<TasksRepository['create']>(),
    findPage: vi.fn<TasksRepository['findPage']>(),
    countByStatus: vi.fn<TasksRepository['countByStatus']>(),
    findById: vi.fn<TasksRepository['findById']>(),
    update: vi.fn<TasksRepository['update']>(),
    delete: vi.fn<TasksRepository['delete']>(),
  };
  let service: TasksService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: OrganizationsService, useValue: organizations },
        { provide: TasksRepository, useValue: repository },
      ],
    }).compile();
    service = moduleRef.get(TasksService);
  });

  beforeEach(() => {
    vi.resetAllMocks();
    organizations.membership.mockResolvedValue({
      userId: USER_ID,
      email: 'ana@example.com',
      name: 'Ana Souza',
      photoKey: null,
      role: 'member',
      joinedAt: new Date('2026-01-01T00:00:00Z'),
    });
  });

  describe('for someone who is not a member', () => {
    beforeEach(() => {
      organizations.membership.mockRejectedValue(
        new OrganizationNotFoundError(),
      );
    });

    it.each([
      [
        'create',
        () => service.create(USER_ID, ORGANIZATION_ID, { title: 'a' }),
      ],
      [
        'list',
        () =>
          service.list(USER_ID, ORGANIZATION_ID, { limit: 20, sort: 'newest' }),
      ],
      ['counts', () => service.counts(USER_ID, ORGANIZATION_ID, {})],
      ['findOne', () => service.findOne(USER_ID, ORGANIZATION_ID, task.id)],
      [
        'update',
        () => service.update(USER_ID, ORGANIZATION_ID, task.id, { title: 'a' }),
      ],
      ['delete', () => service.delete(USER_ID, ORGANIZATION_ID, task.id)],
    ])('%s rejects before touching the tasks', async (_method, call) => {
      await expect(call()).rejects.toThrow(OrganizationNotFoundError);
      expect(organizations.membership).toHaveBeenCalledWith(
        USER_ID,
        ORGANIZATION_ID,
      );
      for (const method of Object.values(repository)) {
        expect(method).not.toHaveBeenCalled();
      }
    });
  });

  describe('create', () => {
    it('creates the task in the organization, by the caller', async () => {
      repository.create.mockResolvedValue(task);

      await expect(
        service.create(USER_ID, ORGANIZATION_ID, { title: task.title }),
      ).resolves.toEqual(task);
      expect(repository.create).toHaveBeenCalledWith(ORGANIZATION_ID, USER_ID, {
        title: task.title,
      });
    });

    it('passes the assignee on', async () => {
      repository.create.mockResolvedValue(task);

      await service.create(USER_ID, ORGANIZATION_ID, {
        title: task.title,
        assigneeId: ASSIGNEE_ID,
      });

      expect(repository.create).toHaveBeenCalledWith(ORGANIZATION_ID, USER_ID, {
        title: task.title,
        assigneeId: ASSIGNEE_ID,
      });
    });
  });

  describe('list', () => {
    it('lists the tasks of the organization', async () => {
      const page = { items: [task], nextCursor: null };
      repository.findPage.mockResolvedValue(page);

      const params = {
        limit: 20,
        status: 'todo',
        q: 'relat',
        sort: 'due',
        after: { sort: 'due', id: task.id, dueAt: null },
      } as const;

      await expect(
        service.list(USER_ID, ORGANIZATION_ID, params),
      ).resolves.toEqual(page);
      expect(repository.findPage).toHaveBeenCalledWith(ORGANIZATION_ID, params);
    });
  });

  describe('counts', () => {
    it('counts the tasks of the organization the search finds', async () => {
      const counts = { all: 2, todo: 1, doing: 0, done: 1 };
      repository.countByStatus.mockResolvedValue(counts);

      await expect(
        service.counts(USER_ID, ORGANIZATION_ID, { q: 'relat' }),
      ).resolves.toEqual(counts);
      expect(repository.countByStatus).toHaveBeenCalledWith(ORGANIZATION_ID, {
        q: 'relat',
      });
    });
  });

  describe('findOne', () => {
    it('resolves with the task of the organization', async () => {
      repository.findById.mockResolvedValue(task);

      await expect(
        service.findOne(USER_ID, ORGANIZATION_ID, task.id),
      ).resolves.toEqual(task);
      expect(repository.findById).toHaveBeenCalledWith(
        ORGANIZATION_ID,
        task.id,
      );
    });

    it('rejects when the organization has no such task', async () => {
      repository.findById.mockResolvedValue(undefined);

      await expect(
        service.findOne(USER_ID, ORGANIZATION_ID, task.id),
      ).rejects.toThrow(TaskNotFoundError);
    });
  });

  describe('update', () => {
    it('resolves with the updated task', async () => {
      repository.update.mockResolvedValue({ ...task, status: 'done' });

      await expect(
        service.update(USER_ID, ORGANIZATION_ID, task.id, { status: 'done' }),
      ).resolves.toEqual({ ...task, status: 'done' });
    });

    it.each([ASSIGNEE_ID, null])(
      'passes the assignee %s on',
      async (assigneeId) => {
        repository.update.mockResolvedValue(task);

        await service.update(USER_ID, ORGANIZATION_ID, task.id, { assigneeId });

        expect(repository.update).toHaveBeenCalledWith(
          ORGANIZATION_ID,
          task.id,
          { assigneeId },
        );
      },
    );

    it('rejects when the organization has no such task', async () => {
      repository.update.mockResolvedValue(undefined);

      await expect(
        service.update(USER_ID, ORGANIZATION_ID, task.id, { status: 'done' }),
      ).rejects.toThrow(TaskNotFoundError);
    });
  });

  describe('delete', () => {
    it('resolves when the task was deleted', async () => {
      repository.delete.mockResolvedValue(true);

      await expect(
        service.delete(USER_ID, ORGANIZATION_ID, task.id),
      ).resolves.toBeUndefined();
    });

    it('rejects when the organization has no such task', async () => {
      repository.delete.mockResolvedValue(false);

      await expect(
        service.delete(USER_ID, ORGANIZATION_ID, task.id),
      ).rejects.toThrow(TaskNotFoundError);
    });
  });
});
