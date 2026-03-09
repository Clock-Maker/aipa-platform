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

export type AssistantConfidence = "LOW" | "MEDIUM" | "HIGH";

export type RecommendationType =
  | "PROCEDURAL_GUIDANCE"
  | "MONITORING_ADVISORY"
  | "RISK_ESCALATION"
  | "INSUFFICIENT_EVIDENCE";

export type ReasoningMode = "RETRIEVAL" | "FALLBACK";

export type GuardrailCode =
  | "DECISION_SUPPORT_ONLY"
  | "MINIMUM_EVIDENCE_GATE"
  | "CRITICAL_RISK_ESCALATION"
  | "LIMITED_CONTEXT_NOTICE";

export type GuardrailApplied = {
  code: GuardrailCode;
  outcome: "APPLIED" | "TRIGGERED";
  message: string;
};

export type RetrievalContextResult = {
  query: string;
  terms: string[];
  mode: ReasoningMode;
  references: IntelligenceReference[];
  safetySignals: SafetySignal[];
  datasetInsights: string[];
  corpusInsights: string[];
};

export type AssistantIntelligenceResult = {
  answer: string;
  rationale: string[];
  confidence: AssistantConfidence;
  recommendationType: RecommendationType;
  citations: IntelligenceReference[];
  references: IntelligenceReference[];
  guardrailsApplied: GuardrailApplied[];
  mode: ReasoningMode;
  insufficientEvidence: boolean;
  safetySignals: SafetySignal[];
  datasetInsights: string[];
  corpusInsights: string[];
};