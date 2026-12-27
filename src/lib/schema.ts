import { z } from 'zod';

/** Схема, которую обязательно должен вернуть модель. */
export const digestSchema = z.object({
  summary: z.string(),
  tasks: z
    .array(
      z.object({
        title: z.string(),
        assignee: z.string().nullable().optional(),
        due: z.string().nullable().optional(),
      }),
    )
    .default([]),
});

export type RawDigest = z.infer<typeof digestSchema>;
export type RawDigestTask = RawDigest['tasks'][number];
