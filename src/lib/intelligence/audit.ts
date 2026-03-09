import type {
  AssistantRecommendationAudit,
  Prisma,
} from "@prisma/client";
import type {
  AssistantConfidence,
  AssistantIntelligenceResult,
  GuardrailApplied,
  IntelligenceReference,
  RecommendationType,
  ReasoningMode,
  SafetySignal,
} from "@/lib/intelligence/types";

type CreateAssistantRecommendationAuditInput = {
  interactionId: string;
  userId: string | null;
  question: string;
  context: string | null;
  intelligence: AssistantIntelligenceResult;
};

export type AssistantRecommendationView = {
  mode: ReasoningMode;
  confidence: AssistantConfidence;
  recommendationType: RecommendationType;
  rationale: string[];
  citations: IntelligenceReference[];
  references: IntelligenceReference[];
  guardrailsApplied: GuardrailApplied[];
  insufficientEvidence: boolean;
  safetySignals: SafetySignal[];
  datasetInsights: string[];
  corpusInsights: string[];
};

function toJson(value: unknown): string {
  return JSON.stringify(value);
}

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function toConfidence(value: string): AssistantConfidence {
  if (value === "HIGH" || value === "MEDIUM" || value === "LOW") {
    return value;
  }

  return "LOW";
}

function toRecommendationType(value: string): RecommendationType {
  if (
    value === "PROCEDURAL_GUIDANCE" ||
    value === "MONITORING_ADVISORY" ||
    value === "RISK_ESCALATION" ||
    value === "INSUFFICIENT_EVIDENCE"
  ) {
    return value;
  }

  return "INSUFFICIENT_EVIDENCE";
}

function toReasoningMode(value: string): ReasoningMode {
  if (value === "RETRIEVAL" || value === "FALLBACK") {
    return value;
  }

  return "FALLBACK";
}

export function buildAssistantRecommendationAuditData(
  input: CreateAssistantRecommendationAuditInput,
): Prisma.AssistantRecommendationAuditUncheckedCreateInput {
  return {
    interactionId: input.interactionId,
    userId: input.userId,
    question: input.question,
    context: input.context,
    answer: input.intelligence.answer,
    rationaleJson: toJson(input.intelligence.rationale),
    confidence: input.intelligence.confidence,
    recommendationType: input.intelligence.recommendationType,
    citationsJson: toJson(input.intelligence.citations),
    guardrailsJson: toJson(input.intelligence.guardrailsApplied),
    safetySignalsJson: toJson(input.intelligence.safetySignals),
    datasetInsightsJson: toJson(input.intelligence.datasetInsights),
    corpusInsightsJson: toJson(input.intelligence.corpusInsights),
    insufficientEvidence: input.intelligence.insufficientEvidence,
    mode: input.intelligence.mode,
  };
}

export function mapAuditToRecommendationView(
  audit: AssistantRecommendationAudit | null | undefined,
): AssistantRecommendationView | undefined {
  if (!audit) {
    return undefined;
  }

  const citations = parseJson<IntelligenceReference[]>(audit.citationsJson, []);

  return {
    mode: toReasoningMode(audit.mode),
    confidence: toConfidence(audit.confidence),
    recommendationType: toRecommendationType(audit.recommendationType),
    rationale: parseJson<string[]>(audit.rationaleJson, []),
    citations,
    references: citations,
    guardrailsApplied: parseJson<GuardrailApplied[]>(audit.guardrailsJson, []),
    insufficientEvidence: audit.insufficientEvidence,
    safetySignals: parseJson<SafetySignal[]>(audit.safetySignalsJson, []),
    datasetInsights: parseJson<string[]>(audit.datasetInsightsJson, []),
    corpusInsights: parseJson<string[]>(audit.corpusInsightsJson, []),
  };
}