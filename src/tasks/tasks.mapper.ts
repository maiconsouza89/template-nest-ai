import type { Task, TaskStatus } from './tasks.table.js';

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * A task as the API shows it. Named fields, so a column added to the table
 * stays out of the responses until it is listed here. The owner is left out:
 * it is always the caller.
 */
export function toTaskResponse(task: Task): TaskResponse {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    dueAt: task.dueAt,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}
