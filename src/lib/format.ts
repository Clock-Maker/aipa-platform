const dictionary = {
  PRE_FLIGHT: "Pre-voo",
  POST_FLIGHT: "Pos-voo",
  EMERGENCY: "Emergencia",
  MAINTENANCE: "Manutencao",
  GENERAL: "Geral",
  LOW: "Baixa",
  MEDIUM: "Media",
  HIGH: "Alta",
  CRITICAL: "Critica",
  OPEN: "Aberta",
  INVESTIGATING: "Em investigacao",
  RESOLVED: "Resolvida",
  CLOSED: "Fechada",
  BRIEFING: "Briefing",
  NOTE: "Nota",
  OBSERVATION: "Observacao",
} as const;

type DictKey = keyof typeof dictionary;

export function enumLabel(value: string): string {
  return dictionary[value as DictKey] ?? value;
}

export function formatDateTime(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function formatDate(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
  }).format(date);
}

export function statusTone(value: string): "neutral" | "success" | "warning" | "danger" {
  if (value === "CRITICAL" || value === "OPEN") {
    return "danger";
  }

  if (value === "INVESTIGATING" || value === "HIGH" || value === "MEDIUM" || value === "OBSERVATION") {
    return "warning";
  }

  if (value === "RESOLVED" || value === "CLOSED" || value === "BRIEFING") {
    return "success";
  }

  return "neutral";
}

export function clipText(value: string, max = 96): string {
  const clean = value.trim();

  if (clean.length <= max) {
    return clean;
  }

  return `${clean.slice(0, max).trim()}...`;
}
