export const CHECKLIST_CATEGORIES = [
  "PRE_FLIGHT",
  "POST_FLIGHT",
  "EMERGENCY",
  "MAINTENANCE",
  "GENERAL",
] as const;

export const INCIDENT_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

export const INCIDENT_STATUSES = ["OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"] as const;

export const NOTE_TYPES = ["BRIEFING", "NOTE", "OBSERVATION"] as const;

export type ChecklistCategory = (typeof CHECKLIST_CATEGORIES)[number];
export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];
export type NoteType = (typeof NOTE_TYPES)[number];

const checklistCategorySet = new Set<string>(CHECKLIST_CATEGORIES);
const incidentSeveritySet = new Set<string>(INCIDENT_SEVERITIES);
const incidentStatusSet = new Set<string>(INCIDENT_STATUSES);
const noteTypeSet = new Set<string>(NOTE_TYPES);

export function isChecklistCategory(value: string): value is ChecklistCategory {
  return checklistCategorySet.has(value);
}

export function isIncidentSeverity(value: string): value is IncidentSeverity {
  return incidentSeveritySet.has(value);
}

export function isIncidentStatus(value: string): value is IncidentStatus {
  return incidentStatusSet.has(value);
}

export function isNoteType(value: string): value is NoteType {
  return noteTypeSet.has(value);
}

export function normalizeQueryValue(value: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}