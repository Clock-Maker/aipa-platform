"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import EmptyState from "@/components/ui/empty-state";
import FeedbackBanner from "@/components/ui/feedback-banner";
import PageHeader from "@/components/ui/page-header";
import Badge from "@/components/ui/badge";
import type {
  ApiErrorPayload,
  AssistantInteractionPayload,
} from "@/lib/contracts";
import { formatDateTime } from "@/lib/format";
import { apiErrorMessage, readJson } from "@/lib/http-client";
import type {
  AssistantConfidence,
  RecommendationType,
} from "@/lib/intelligence/types";

const quickPrompts = [
  {
    question: "Quais pontos devo reforcar no briefing de saida com teto baixo?",
    context: "briefing,meteorologia",
  },
  {
    question: "Quais itens sao criticos em um checklist de pre-voo rapido?",
    context: "checklist,pre-flight",
  },
  {
    question: "Como registrar uma ocorrencia com boa rastreabilidade tecnica?",
    context: "incident-log,quality",
  },
];

function confidenceTone(
  value: AssistantConfidence,
): "neutral" | "warning" | "success" {
  if (value === "HIGH") {
    return "success";
  }

  if (value === "MEDIUM") {
    return "warning";
  }

  return "neutral";
}

function recommendationTone(
  value: RecommendationType,
): "neutral" | "warning" | "danger" | "success" {
  if (value === "RISK_ESCALATION") {
    return "danger";
  }

  if (value === "INSUFFICIENT_EVIDENCE") {
    return "warning";
  }

  if (value === "PROCEDURAL_GUIDANCE") {
    return "success";
  }

  return "neutral";
}

function recommendationLabel(value: RecommendationType): string {
  if (value === "RISK_ESCALATION") {
    return "Escalonamento de risco";
  }

  if (value === "PROCEDURAL_GUIDANCE") {
    return "Orientacao procedural";
  }

  if (value === "INSUFFICIENT_EVIDENCE") {
    return "Base insuficiente";
  }

  return "Advisory de monitoramento";
}

export default function AssistantPanel() {
  const [question, setQuestion] = useState("");
  const [context, setContext] = useState("operacional");
  const [interactions, setInteractions] = useState<AssistantInteractionPayload[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/assistant/messages", {
        cache: "no-store",
      });
      const data = await readJson<
        { interactions?: AssistantInteractionPayload[] } & ApiErrorPayload
      >(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao carregar historico do assistente."));
        return;
      }

      setInteractions(data?.interactions ?? []);
      setError(null);
    } catch {
      setError("Falha ao carregar historico do assistente.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const normalizedQuestion = question.trim();
    if (normalizedQuestion.length < 4) {
      setError("Descreva uma pergunta operacional com pelo menos 4 caracteres.");
      return;
    }

    setSending(true);

    try {
      const response = await fetch("/api/assistant/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: normalizedQuestion,
          context: context.trim() || null,
        }),
      });

      const data = await readJson<
        { interaction?: AssistantInteractionPayload } & ApiErrorPayload
      >(response);
      const interaction = data?.interaction;

      if (!response.ok || !interaction) {
        setError(apiErrorMessage(data, "Nao foi possivel processar a pergunta no momento."));
        return;
      }

      setInteractions((prev) => [...prev, interaction]);
      setQuestion("");
    } catch {
      setError("Nao foi possivel processar a pergunta no momento.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="module-surface">
      <PageHeader
        title="Assistente Inteligente Contextual"
        description="Consulta assistiva com Safety Reasoning Layer v0: recomendacao estruturada, explicavel e auditavel. Nao substitui SOP, QRH ou decisao da tripulacao."
      />

      <div className="list-split">
        <section className="chat-card">
          <h3>Painel de Consulta</h3>
          <p className="muted small" style={{ marginTop: 6 }}>
            Retrieval + Reasoning + Guardrails. Todas as respostas permanecem em
            decision support.
          </p>

          <div className="suggestion-grid" style={{ marginTop: 12 }}>
            {quickPrompts.map((prompt) => (
              <button
                key={prompt.question}
                type="button"
                className="suggestion-chip"
                onClick={() => {
                  setQuestion(prompt.question);
                  setContext(prompt.context);
                }}
              >
                {prompt.question}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="stack gap-12" style={{ marginTop: 12 }}>
            <label className="field">
              <span>Pergunta operacional</span>
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ex.: Quais pontos devo priorizar no briefing de saida em meteo degradada?"
                required
              />
            </label>

            <label className="field">
              <span>Contexto</span>
              <input
                value={context}
                onChange={(event) => setContext(event.target.value)}
                placeholder="briefing, meteo, checklist"
              />
            </label>

            <button type="submit" className="button primary" disabled={sending}>
              {sending ? "Consultando..." : "Enviar consulta"}
            </button>
          </form>

          <div style={{ marginTop: 10 }}>
            <FeedbackBanner tone="error" message={error} />
          </div>
        </section>

        <section className="chat-card">
          <div className="page-header">
            <h3>Historico de Interacoes</h3>
            <button
              type="button"
              className="button ghost"
              onClick={() => void loadHistory()}
            >
              Recarregar
            </button>
          </div>

          {loading ? <p className="muted">Carregando historico...</p> : null}

          {!loading && interactions.length === 0 ? (
            <EmptyState
              title="Sem interacoes registradas"
              description="Envie uma consulta para iniciar historico rastreavel do assistente."
            />
          ) : null}

          <div className="chat-feed" style={{ marginTop: 10 }}>
            {interactions.map((entry) => (
              <div key={entry.id} className="stack gap-12">
                <div className="chat-item user">
                  <p className="muted small">Usuario - {formatDateTime(entry.createdAt)}</p>
                  <p>{entry.question}</p>
                </div>

                <div className="chat-item assistant">
                  <div className="page-header" style={{ alignItems: "center" }}>
                    <p className="muted small">AIPA Assistente</p>
                    <div className="inline" style={{ gap: 6 }}>
                      {entry.intelligence?.confidence ? (
                        <Badge
                          label={`Confianca: ${entry.intelligence.confidence}`}
                          tone={confidenceTone(entry.intelligence.confidence)}
                        />
                      ) : null}
                      {entry.intelligence?.recommendationType ? (
                        <Badge
                          label={recommendationLabel(
                            entry.intelligence.recommendationType,
                          )}
                          tone={recommendationTone(
                            entry.intelligence.recommendationType,
                          )}
                        />
                      ) : null}
                    </div>
                  </div>

                  <p style={{ whiteSpace: "pre-line" }}>{entry.answer}</p>

                  {entry.intelligence?.insufficientEvidence ? (
                    <p className="muted small">
                      Base insuficiente: inclua mais contexto tecnico para elevar a
                      confianca da recomendacao.
                    </p>
                  ) : null}

                  {entry.intelligence?.rationale?.length ? (
                    <div className="assistant-sources">
                      <p className="muted small">Rationale</p>
                      <ul className="source-list">
                        {entry.intelligence.rationale.map((line, index) => (
                          <li key={`${entry.id}-rationale-${index}`}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {entry.references.length > 0 ? (
                    <div className="assistant-sources">
                      <p className="muted small">Citacoes e referencias internas</p>
                      <ul className="source-list">
                        {entry.references.map((source) => (
                          <li key={`${entry.id}-${source.kind}-${source.id}`}>
                            <Link href={source.href}>{source.title}</Link>
                            <span className="muted small"> ({source.kind})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {entry.intelligence?.guardrailsApplied?.length ? (
                    <div className="assistant-sources">
                      <p className="muted small">Guardrails aplicados</p>
                      <ul className="source-list">
                        {entry.intelligence.guardrailsApplied.map((guardrail) => (
                          <li key={`${entry.id}-${guardrail.code}`}>
                            <strong>{guardrail.code}</strong>: {guardrail.outcome} -{" "}
                            {guardrail.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {entry.intelligence?.safetySignals?.length ? (
                    <div className="assistant-sources">
                      <p className="muted small">Sinais de regras operacionais</p>
                      <ul className="source-list">
                        {entry.intelligence.safetySignals.map((signal) => (
                          <li key={`${entry.id}-${signal.ruleCode}`}>
                            <strong>{signal.ruleCode}</strong>: {signal.title}
                            <span className="muted small"> ({signal.severityHint})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {entry.intelligence?.datasetInsights?.length ? (
                    <div className="assistant-sources">
                      <p className="muted small">Insights de datasets estruturados</p>
                      <ul className="source-list">
                        {entry.intelligence.datasetInsights.map((insight, index) => (
                          <li key={`${entry.id}-dataset-${index}`}>{insight}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {entry.intelligence?.corpusInsights?.length ? (
                    <div className="assistant-sources">
                      <p className="muted small">Licoes de corpus de ocorrencias</p>
                      <ul className="source-list">
                        {entry.intelligence.corpusInsights.map((insight, index) => (
                          <li key={`${entry.id}-corpus-${index}`}>{insight}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}