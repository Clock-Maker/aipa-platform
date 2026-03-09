import type { RetrievalContextResult } from "@/lib/intelligence/types";
import type { SafetyReasoningDecision } from "@/lib/intelligence/safety-reasoning";

function recommendationLabel(type: SafetyReasoningDecision["recommendationType"]): string {
  switch (type) {
    case "RISK_ESCALATION":
      return "Escalonamento de risco";
    case "PROCEDURAL_GUIDANCE":
      return "Orientacao procedural";
    case "MONITORING_ADVISORY":
      return "Advisory de monitoramento";
    case "INSUFFICIENT_EVIDENCE":
      return "Base insuficiente";
    default:
      return type;
  }
}

export function composeSafetyAnswer(
  question: string,
  decision: SafetyReasoningDecision,
  retrieval: RetrievalContextResult,
): string {
  const lines: string[] = [];

  lines.push("Analise assistiva estruturada do AIPA (Safety Reasoning Layer v0).");
  lines.push(`Tipo de recomendacao: ${recommendationLabel(decision.recommendationType)}.`);
  lines.push(`Recomendacao: ${decision.primaryRecommendation}`);

  if (retrieval.safetySignals.length > 0) {
    lines.push(
      `Sinais de regra: ${retrieval.safetySignals
        .slice(0, 3)
        .map((signal) => `${signal.ruleCode} (${signal.severityHint})`)
        .join(", ")}.`,
    );
  }

  if (retrieval.datasetInsights.length > 0) {
    lines.push(`Dados estruturados relevantes: ${retrieval.datasetInsights.slice(0, 2).join(" | ")}.`);
  }

  if (retrieval.corpusInsights.length > 0) {
    lines.push(`Licoes de ocorrencias relacionadas: ${retrieval.corpusInsights.slice(0, 2).join(" | ")}.`);
  }

  if (decision.insufficientEvidence) {
    lines.push(
      "Nao ha base suficiente para resposta operacional especifica neste momento. Inclua mais contexto tecnico para elevar confianca.",
    );
  }

  lines.push(`Pergunta analisada: \"${question.trim()}\".`);
  lines.push(
    "AIPA e uma ferramenta de decision support. Esta recomendacao nao substitui SOP, QRH, MEL ou julgamento tecnico da tripulacao.",
  );

  return lines.join("\n\n");
}