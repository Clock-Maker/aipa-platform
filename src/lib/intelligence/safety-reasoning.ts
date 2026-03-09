import type {
  AssistantConfidence,
  GuardrailApplied,
  IntelligenceReference,
  RecommendationType,
  RetrievalContextResult,
} from "@/lib/intelligence/types";

export type SafetyReasoningDecision = {
  recommendationType: RecommendationType;
  confidence: AssistantConfidence;
  rationale: string[];
  citations: IntelligenceReference[];
  guardrailsApplied: GuardrailApplied[];
  insufficientEvidence: boolean;
  primaryRecommendation: string;
};

function computeConfidence(
  recommendationType: RecommendationType,
  citations: IntelligenceReference[],
  hasCriticalSignal: boolean,
): AssistantConfidence {
  if (recommendationType === "INSUFFICIENT_EVIDENCE") {
    return "LOW";
  }

  if (recommendationType === "RISK_ESCALATION") {
    if (hasCriticalSignal && citations.length >= 2) {
      return "HIGH";
    }

    return "MEDIUM";
  }

  if (recommendationType === "PROCEDURAL_GUIDANCE") {
    if (citations.length >= 4 && citations[0]?.score >= 14) {
      return "HIGH";
    }

    return citations.length >= 2 ? "MEDIUM" : "LOW";
  }

  return citations.length > 0 ? "MEDIUM" : "LOW";
}

function buildRationale(
  retrieval: RetrievalContextResult,
  recommendationType: RecommendationType,
  insufficientEvidence: boolean,
): string[] {
  const lines: string[] = [];

  lines.push(
    `Evidencias correlacionadas: ${retrieval.references.length} referencias, ${retrieval.safetySignals.length} sinais de regra, ${retrieval.datasetInsights.length} insights de dataset e ${retrieval.corpusInsights.length} insights de corpus.`,
  );

  if (retrieval.references.length > 0) {
    lines.push(
      `Referencias principais: ${retrieval.references
        .slice(0, 3)
        .map((item) => item.title)
        .join("; ")}.`,
    );
  }

  if (retrieval.safetySignals.length > 0) {
    lines.push(
      `Regras acionadas: ${retrieval.safetySignals
        .slice(0, 3)
        .map((item) => `${item.ruleCode} (${item.severityHint})`)
        .join(", ")}.`,
    );
  }

  if (insufficientEvidence) {
    lines.push(
      "Nao ha base suficiente para recomendacao operacional especifica. Forneca fase de voo, aeronave, condicao meteo e anomalia observada para elevar confianca.",
    );
  } else if (recommendationType === "RISK_ESCALATION") {
    lines.push(
      "Pelo menos um sinal critico foi identificado. Priorize consulta imediata aos procedimentos oficiais aplicaveis e coordene escalonamento operacional.",
    );
  }

  return lines;
}

function buildPrimaryRecommendation(
  recommendationType: RecommendationType,
  retrieval: RetrievalContextResult,
): string {
  if (recommendationType === "INSUFFICIENT_EVIDENCE") {
    return "Coletar contexto adicional antes de qualquer acao: fase de voo, aeronave, condicao operacional, sintomas observados e referencias de procedimento.";
  }

  if (recommendationType === "RISK_ESCALATION") {
    const topRule = retrieval.safetySignals[0];

    if (topRule) {
      return `Sinal critico identificado (${topRule.ruleCode}). Recomendado validar QRH/SOP correspondente, reforcar CRM e alinhar decisao com ATC/OCC sem atrasar avaliacao de risco.`;
    }

    return "Risco elevado detectado. Recomendado escalar revisao operacional com referencia imediata a SOP/QRH e coordenacao com OCC.";
  }

  if (recommendationType === "PROCEDURAL_GUIDANCE") {
    return "Aplicar orientacao procedural com base nas referencias citadas, registrar premissas e confirmar aderencia a SOP/QRH antes da decisao final da tripulacao.";
  }

  return "Manter monitoramento ativo, revisar referencias relacionadas e atualizar o contexto caso surjam novos sinais operacionais.";
}

function computeRecommendationType(
  retrieval: RetrievalContextResult,
  insufficientEvidence: boolean,
  hasCriticalSignal: boolean,
): RecommendationType {
  if (insufficientEvidence) {
    return "INSUFFICIENT_EVIDENCE";
  }

  if (hasCriticalSignal) {
    return "RISK_ESCALATION";
  }

  if (retrieval.references.length >= 3 || retrieval.safetySignals.length > 0) {
    return "PROCEDURAL_GUIDANCE";
  }

  return "MONITORING_ADVISORY";
}

function buildGuardrails(
  context: string | null,
  insufficientEvidence: boolean,
  hasCriticalSignal: boolean,
): GuardrailApplied[] {
  const normalizedContext = context?.trim() ?? "";

  return [
    {
      code: "DECISION_SUPPORT_ONLY",
      outcome: "APPLIED",
      message:
        "A resposta permanece em decision support e nao substitui procedimentos oficiais nem julgamento tecnico da tripulacao.",
    },
    {
      code: "MINIMUM_EVIDENCE_GATE",
      outcome: insufficientEvidence ? "TRIGGERED" : "APPLIED",
      message: insufficientEvidence
        ? "Base insuficiente para recomendacao operacional confiavel."
        : "Base minima de evidencia satisfeita para recomendacao assistiva.",
    },
    {
      code: "CRITICAL_RISK_ESCALATION",
      outcome: hasCriticalSignal ? "TRIGGERED" : "APPLIED",
      message: hasCriticalSignal
        ? "Sinal critico detectado, recomendando escalonamento imediato para SOP/QRH e coordenacao operacional."
        : "Nenhum sinal critico dominante detectado no contexto atual.",
    },
    {
      code: "LIMITED_CONTEXT_NOTICE",
      outcome: normalizedContext.length >= 3 ? "APPLIED" : "TRIGGERED",
      message:
        normalizedContext.length >= 3
          ? "Contexto adicional fornecido para aumentar rastreabilidade da recomendacao."
          : "Contexto adicional limitado; incluir fase de voo, aeronave e condicoes melhora confianca.",
    },
  ];
}

export function runSafetyReasoning(
  context: string | null,
  retrieval: RetrievalContextResult,
): SafetyReasoningDecision {
  const citations = retrieval.references.slice(0, 6);
  const evidenceUnits =
    citations.length +
    retrieval.safetySignals.length +
    retrieval.datasetInsights.length +
    retrieval.corpusInsights.length;

  const insufficientEvidence = evidenceUnits < 2 || citations.length === 0;
  const hasCriticalSignal = retrieval.safetySignals.some(
    (signal) => signal.severityHint === "CRITICAL",
  );

  const recommendationType = computeRecommendationType(
    retrieval,
    insufficientEvidence,
    hasCriticalSignal,
  );

  const confidence = computeConfidence(
    recommendationType,
    citations,
    hasCriticalSignal,
  );

  const guardrailsApplied = buildGuardrails(
    context,
    insufficientEvidence,
    hasCriticalSignal,
  );

  const rationale = buildRationale(
    retrieval,
    recommendationType,
    insufficientEvidence,
  );

  return {
    recommendationType,
    confidence,
    rationale,
    citations,
    guardrailsApplied,
    insufficientEvidence,
    primaryRecommendation: buildPrimaryRecommendation(
      recommendationType,
      retrieval,
    ),
  };
}