import { z } from 'zod';
import { accountNameSchema } from './users.mapper.js';

export const updateMeSchema = z.object({ name: accountNameSchema });
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
