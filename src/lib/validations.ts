import { z } from "zod";
import {
  CHECKLIST_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  NOTE_TYPES,
} from "@/lib/domain";

const requiredText = (min: number, max: number) => z.string().trim().min(min).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();

const checklistItemSchema = z.object({
  id: z.string().cuid().optional(),
  label: requiredText(2, 160),
  sortOrder: z.number().int().min(1),
  isCompleted: z.boolean().default(false),
  note: optionalText(500),
});

export const checklistSchema = z.object({
  title: requiredText(3, 120),
  category: z.enum(CHECKLIST_CATEGORIES),
  description: optionalText(500),
  items: z.array(checklistItemSchema).min(1),
});

export const incidentSchema = z.object({
  title: requiredText(3, 160),
  category: requiredText(2, 80),
  description: requiredText(8, 2000),
  severity: z.enum(INCIDENT_SEVERITIES),
  status: z.enum(INCIDENT_STATUSES),
  occurredAt: z.string().datetime(),
  observations: optionalText(1000),
});

export const knowledgeSchema = z.object({
  title: requiredText(3, 160),
  category: requiredText(2, 80),
  tags: optionalText(300),
  content: requiredText(8, 6000),
  reference: optionalText(200),
});

export const briefingSchema = z.object({
  title: requiredText(3, 160),
  type: z.enum(NOTE_TYPES),
  content: requiredText(8, 4000),
  flightRef: optionalText(40),
  eventDate: z.string().datetime().optional().nullable(),
});

export const assistantPromptSchema = z.object({
  question: requiredText(4, 2000),
  context: optionalText(120),
});

export const intelligenceSearchQuerySchema = z.object({
  q: requiredText(3, 200),
  limit: z.coerce.number().int().min(1).max(20).default(6),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
});

export const entityIdSchema = z.string().cuid();
