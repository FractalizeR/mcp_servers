import { z } from 'zod';

export const DeleteGridParamsSchema = z.object({
  idx: z.string().uuid().describe('ID таблицы (UUID)'),
});

export const DeleteGridOutputDataSchema = z.object({
  message: z.string(),
});
