import { retrieveOperationalContext } from "@/lib/intelligence/retrieval";
import { composeSafetyAnswer } from "@/lib/intelligence/presentation";
import { runSafetyReasoning } from "@/lib/intelligence/safety-reasoning";
import type { AssistantIntelligenceResult } from "@/lib/intelligence/types";

export async function generateOperationalAssistantResponse(
  question: string,
  context: string | null,
): Promise<AssistantIntelligenceResult> {
  const retrieval = await retrieveOperationalContext(question, context);
  const reasoning = runSafetyReasoning(context, retrieval);

  return {
    answer: composeSafetyAnswer(question, reasoning, retrieval),
    rationale: reasoning.rationale,
    confidence: reasoning.confidence,
    recommendationType: reasoning.recommendationType,
    citations: reasoning.citations,
    references: reasoning.citations,
    guardrailsApplied: reasoning.guardrailsApplied,
    mode: retrieval.mode,
    insufficientEvidence: reasoning.insufficientEvidence,
    safetySignals: retrieval.safetySignals,
    datasetInsights: retrieval.datasetInsights,
    corpusInsights: retrieval.corpusInsights,
  };
}