import { Test } from '@nestjs/testing';
import { TaskNotFoundError, TaskTitleTakenError } from './tasks.errors.js';
import { TasksRepository } from './tasks.repository.js';
import { TasksService } from './tasks.service.js';
import type { Task } from './tasks.table.js';

const OWNER_ID = '0198c0de-0000-7000-8000-000000000000';
const task: Task = {
  id: '0198c0de-0000-7000-8000-000000000001',
  ownerId: OWNER_ID,
  title: 'Write the report',
  description: null,
  status: 'todo',
  dueAt: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('TasksService', () => {
  const create = vi.fn<TasksRepository['create']>();
  const findById = vi.fn<TasksRepository['findById']>();
  const findPage = vi.fn<TasksRepository['findPage']>();
  const update = vi.fn<TasksRepository['update']>();
  const remove = vi.fn<TasksRepository['delete']>();
  let service: TasksService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        TasksService,
        {
          provide: TasksRepository,
          useValue: { create, findById, findPage, update, delete: remove },
        },
      ],
    }).compile();
    service = moduleRef.get(TasksService);
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('create', () => {
    it('creates the task for the owner', async () => {
      create.mockResolvedValue(task);

      await expect(
        service.create(OWNER_ID, { title: 'Write the report' }),
      ).resolves.toEqual(task);
      expect(create).toHaveBeenCalledWith(OWNER_ID, {
        title: 'Write the report',
      });
    });

    it('lets the error of a taken title through', async () => {
      create.mockRejectedValue(new TaskTitleTakenError());

      await expect(
        service.create(OWNER_ID, { title: 'Write the report' }),
      ).rejects.toThrow(TaskTitleTakenError);
    });
  });

  describe('list', () => {
    it('reads a page of the tasks of the owner, with the filter', async () => {
      findPage.mockResolvedValue({ items: [task], nextCursor: task.id });

      await expect(
        service.list(OWNER_ID, { limit: 1, status: 'todo' }),
      ).resolves.toEqual({ items: [task], nextCursor: task.id });
      expect(findPage).toHaveBeenCalledWith(OWNER_ID, {
        limit: 1,
        status: 'todo',
      });
    });
  });

  describe('findOne', () => {
    it('resolves with the task of the owner', async () => {
      findById.mockResolvedValue(task);

      await expect(service.findOne(OWNER_ID, task.id)).resolves.toEqual(task);
      expect(findById).toHaveBeenCalledWith(OWNER_ID, task.id);
    });

    it('rejects when the owner has no such task', async () => {
      findById.mockResolvedValue(undefined);

      await expect(service.findOne(OWNER_ID, task.id)).rejects.toThrow(
        TaskNotFoundError,
      );
    });
  });

  describe('update', () => {
    it('resolves with the updated task', async () => {
      update.mockResolvedValue({ ...task, status: 'done' });

      await expect(
        service.update(OWNER_ID, task.id, { status: 'done' }),
      ).resolves.toEqual({ ...task, status: 'done' });
      expect(update).toHaveBeenCalledWith(OWNER_ID, task.id, {
        status: 'done',
      });
    });

    it('rejects when the owner has no such task', async () => {
      update.mockResolvedValue(undefined);

      await expect(
        service.update(OWNER_ID, task.id, { status: 'done' }),
      ).rejects.toThrow(TaskNotFoundError);
    });
  });

  describe('delete', () => {
    it('deletes the task of the owner', async () => {
      remove.mockResolvedValue(true);

      await expect(service.delete(OWNER_ID, task.id)).resolves.toBeUndefined();
      expect(remove).toHaveBeenCalledWith(OWNER_ID, task.id);
    });

    it('rejects when the owner has no such task', async () => {
      remove.mockResolvedValue(false);

      await expect(service.delete(OWNER_ID, task.id)).rejects.toThrow(
        TaskNotFoundError,
      );
    });
  });
});
