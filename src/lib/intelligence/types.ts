export type IntelligenceSourceKind = "KNOWLEDGE" | "INCIDENT" | "CHECKLIST";

export type IntelligenceReference = {
  kind: IntelligenceSourceKind;
  id: string;
  title: string;
  href: string;
  snippet: string;
  score: number;
};

export type KnowledgeIntelligenceHit = {
  id: string;
  title: string;
  category: string;
  tags: string | null;
  reference: string | null;
  updatedAt: string;
  snippet: string;
  score: number;
  matchedTerms: string[];
  href: string;
};

export type SafetySignal = {
  ruleCode: string;
  title: string;
  severityHint: string;
  recommendation: string;
  matchScore: number;
};

export type AssistantIntelligenceResult = {
  answer: string;
  references: IntelligenceReference[];
  confidence: "LOW" | "MEDIUM" | "HIGH";
  mode: "RETRIEVAL" | "FALLBACK";
  safetySignals: SafetySignal[];
  datasetInsights: string[];
  corpusInsights: string[];
};
