export type DashboardSummary = {
  stats: {
    checklistTotal: number;
    incidentTotal: number;
    incidentOpen: number;
    incidentInvestigating: number;
    incidentCriticalOpen: number;
    knowledgeTotal: number;
    briefingTotal: number;
    assistantTotal: number;
    completionRate: number;
    readinessScore: number;
  };
  recent: {
    incidents: Array<{
      id: string;
      title: string;
      status: string;
      severity: string;
      occurredAt: string;
    }>;
    briefings: Array<{
      id: string;
      title: string;
      type: string;
      createdAt: string;
    }>;
  };
};

export type ApiErrorPayload = {
  error?: string;
  details?: unknown;
};

export type PaginationPayload = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AuthProfilePayload = {
  user: {
    userId: string;
    email: string;
    name: string;
    role: string;
  };
  permissions: string[];
};
