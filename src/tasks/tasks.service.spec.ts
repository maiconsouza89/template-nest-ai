import { Test } from '@nestjs/testing';
import { TaskNotFoundError } from './tasks.errors.js';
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
  const repository = {
    findById: vi.fn<TasksRepository['findById']>(),
    update: vi.fn<TasksRepository['update']>(),
    delete: vi.fn<TasksRepository['delete']>(),
  };
  let service: TasksService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: TasksRepository, useValue: repository },
      ],
    }).compile();
    service = moduleRef.get(TasksService);
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('findOne', () => {
    it('resolves with the task of the owner', async () => {
      repository.findById.mockResolvedValue(task);

      await expect(service.findOne(OWNER_ID, task.id)).resolves.toEqual(task);
      expect(repository.findById).toHaveBeenCalledWith(OWNER_ID, task.id);
    });

    it('rejects when the owner has no such task', async () => {
      repository.findById.mockResolvedValue(undefined);

      await expect(service.findOne(OWNER_ID, task.id)).rejects.toThrow(
        TaskNotFoundError,
      );
    });
  });

  describe('update', () => {
    it('resolves with the updated task', async () => {
      repository.update.mockResolvedValue({ ...task, status: 'done' });

      await expect(
        service.update(OWNER_ID, task.id, { status: 'done' }),
      ).resolves.toEqual({ ...task, status: 'done' });
    });

    it('rejects when the owner has no such task', async () => {
      repository.update.mockResolvedValue(undefined);

      await expect(
        service.update(OWNER_ID, task.id, { status: 'done' }),
      ).rejects.toThrow(TaskNotFoundError);
    });
  });

  describe('delete', () => {
    it('resolves when the task was deleted', async () => {
      repository.delete.mockResolvedValue(true);

      await expect(service.delete(OWNER_ID, task.id)).resolves.toBeUndefined();
    });

    it('rejects when the owner has no such task', async () => {
      repository.delete.mockResolvedValue(false);

      await expect(service.delete(OWNER_ID, task.id)).rejects.toThrow(
        TaskNotFoundError,
      );
    });
  });
});
