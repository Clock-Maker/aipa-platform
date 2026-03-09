import {
  CHECKLIST_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  NOTE_TYPES,
} from "@/lib/domain";

export const checklistCategoryOptions = [
  { value: CHECKLIST_CATEGORIES[0], label: "Pre-voo" },
  { value: CHECKLIST_CATEGORIES[1], label: "Pos-voo" },
  { value: CHECKLIST_CATEGORIES[2], label: "Emergencia" },
  { value: CHECKLIST_CATEGORIES[3], label: "Manutencao" },
  { value: CHECKLIST_CATEGORIES[4], label: "Geral" },
] as const;

export const incidentSeverityOptions = [
  { value: INCIDENT_SEVERITIES[0], label: "Baixa" },
  { value: INCIDENT_SEVERITIES[1], label: "Media" },
  { value: INCIDENT_SEVERITIES[2], label: "Alta" },
  { value: INCIDENT_SEVERITIES[3], label: "Critica" },
] as const;

export const incidentStatusOptions = [
  { value: INCIDENT_STATUSES[0], label: "Aberta" },
  { value: INCIDENT_STATUSES[1], label: "Em investigacao" },
  { value: INCIDENT_STATUSES[2], label: "Resolvida" },
  { value: INCIDENT_STATUSES[3], label: "Fechada" },
] as const;

export const noteTypeOptions = [
  { value: NOTE_TYPES[0], label: "Briefing" },
  { value: NOTE_TYPES[1], label: "Nota" },
  { value: NOTE_TYPES[2], label: "Observacao" },
] as const;

export const moduleLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/assistant", label: "Assistente" },
  { href: "/checklists", label: "Checklists" },
  { href: "/incidents", label: "Ocorrencias" },
  { href: "/knowledge", label: "Knowledge Base" },
  { href: "/briefings", label: "Briefings e Notes" },
] as const;

export const moduleDescriptions = [
  {
    href: "/assistant",
    title: "Assistente Contextual",
    description: "Consulta orientada para apoio operacional e organizacao informacional.",
  },
  {
    href: "/checklists",
    title: "Checklists",
    description: "Controle de procedimentos por fase operacional e categoria de uso.",
  },
  {
    href: "/incidents",
    title: "Incident Log",
    description: "Rastreabilidade de eventos com severidade, status e historico tecnico.",
  },
  {
    href: "/knowledge",
    title: "Knowledge Base",
    description: "Central de documentos, referencias e notas tecnicas de operacao.",
  },
  {
    href: "/briefings",
    title: "Briefings e Notes",
    description: "Registro de preparacao operacional, observacoes e apontamentos.",
  },
] as const;