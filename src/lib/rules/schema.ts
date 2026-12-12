import { z } from "zod";

/**
 * Both files are versioned JSON bundled with the app, not database rows
 * and not code (docs/product-brief.md §7.4) -- inspectable,
 * diffable, and citable by version when a date is later challenged.
 * These schemas are what "validate against their schemas" (task 3.1)
 * actually checks at load time; see load.ts.
 */

const TimeOfDay = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "expected HH:mm, 24-hour");

export const RuleSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("notify_landlord"),
    trigger: z.literal("case_created"),
    offsetDays: z.number().int().nonnegative(),
    label: z.string().min(1),
    basis: z.string().min(1),
    note: z.string().min(1),
  }),
  z.object({
    kind: z.literal("declare_reservation"),
    trigger: z.literal("landlord_notified"),
    offsetDays: z.number().int().nonnegative(),
    once: z.literal(true),
    label: z.string().min(1),
    basis: z.string().min(1),
    note: z.string().min(1),
  }),
]);

export const RuleSetFileSchema = z.object({
  version: z.string().min(1),
  rules: z.array(RuleSchema),
});

export const PlaybookScheduleSchema = z.object({
  everyDays: z.number().int().positive(),
  atTimes: z.array(TimeOfDay).min(1),
});

export const PlaybookStepSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  hint: z.string().min(1),
  promptAfterDays: z.number().int().nonnegative(),
  schedule: PlaybookScheduleSchema.optional(),
  expectedEntryKind: z
    .enum(["note", "measurement", "ventilation", "attachment", "communication", "correction"])
    .optional(),
});

export const PlaybookFileSchema = z.object({
  version: z.string().min(1),
  playbooks: z.record(z.string(), z.array(PlaybookStepSchema)),
});

export type RuleSetFile = z.infer<typeof RuleSetFileSchema>;
export type Rule = z.infer<typeof RuleSchema>;
export type PlaybookFile = z.infer<typeof PlaybookFileSchema>;
export type PlaybookStep = z.infer<typeof PlaybookStepSchema>;
