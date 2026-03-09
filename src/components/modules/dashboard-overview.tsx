"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/ui/page-header";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import StatCard from "@/components/ui/stat-card";
import { moduleDescriptions } from "@/lib/constants";
import { enumLabel, formatDateTime, statusTone } from "@/lib/format";

type DashboardSummary = {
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

type Priority = {
  level: "danger" | "warning" | "success";
  title: string;
  description: string;
  href: string;
};

function readinessLabel(score: number): string {
  if (score >= 80) {
    return "Alta prontidao";
  }

  if (score >= 60) {
    return "Prontidao moderada";
  }

  return "Prontidao sob atencao";
}

function readinessTone(score: number): "success" | "warning" | "danger" {
  if (score >= 80) {
    return "success";
  }

  if (score >= 60) {
    return "warning";
  }

  return "danger";
}

export default function DashboardOverview() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/dashboard/summary", { cache: "no-store" });
      const data = (await response.json()) as DashboardSummary & { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Falha ao carregar o dashboard operacional.");
        return;
      }

      setSummary(data);
      setLastUpdatedAt(new Date().toISOString());
    } catch {
      setError("Falha ao carregar o dashboard operacional.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const riskNote = useMemo(() => {
    if (!summary) {
      return "Sem dados para avaliacao.";
    }

    const activeIncidents = summary.stats.incidentOpen + summary.stats.incidentInvestigating;

    if (summary.stats.incidentCriticalOpen > 0) {
      return "Existem ocorrencias criticas ativas. Priorize analise imediata e mitigacao.";
    }

    if (activeIncidents > 4) {
      return "Volume de ocorrencias elevado. Recomenda-se triagem reforcada e acompanhamento continuo.";
    }

    return "Sem alertas criticos neste momento. Mantenha monitoramento continuo do cenario.";
  }, [summary]);

  const priorities = useMemo<Priority[]>(() => {
    if (!summary) {
      return [];
    }

    const items: Priority[] = [];

    if (summary.stats.incidentCriticalOpen > 0) {
      items.push({
        level: "danger",
        title: "Mitigar ocorrencias criticas",
        description: "Existem registros criticos abertos que exigem tratativa imediata.",
        href: "/incidents",
      });
    }

    if (summary.stats.incidentOpen + summary.stats.incidentInvestigating > 3) {
      items.push({
        level: "warning",
        title: "Reforcar triagem de incidentes",
        description: "A fila de analise operacional esta acima do volume recomendado.",
        href: "/incidents",
      });
    }

    if (summary.stats.completionRate < 70) {
      items.push({
        level: "warning",
        title: "Aumentar aderencia aos checklists",
        description: "A taxa de conclusao esta abaixo da meta operacional sugerida.",
        href: "/checklists",
      });
    }

    if (summary.stats.knowledgeTotal < 5) {
      items.push({
        level: "warning",
        title: "Expandir base tecnica",
        description: "Adicionar mais procedimentos e referencias para suporte contextual.",
        href: "/knowledge",
      });
    }

    if (items.length === 0) {
      items.push({
        level: "success",
        title: "Cenario operacional estavel",
        description: "Sem pendencias criticas no momento. Continue monitoramento e registro historico.",
        href: "/dashboard",
      });
    }

    return items;
  }, [summary]);

  return (
    <div className="module-surface">
      <PageHeader
        title="Dashboard Operacional"
        description="Visao consolidada de prontidao, rastreabilidade e uso dos modulos do AIPA."
        actions={
          <button type="button" className="button ghost" onClick={() => void loadSummary()}>
            Atualizar
          </button>
        }
      />

      {error ? (
        <p className="error">
          {error} Verifique se o banco local foi inicializado e tente novamente.
        </p>
      ) : null}
      {loading && !summary ? <p className="muted">Carregando indicadores operacionais...</p> : null}

      {!loading && !summary && !error ? (
        <EmptyState
          title="Sem dados para o dashboard"
          description="Inicialize a base demo para visualizar indicadores e atividade recente."
          ctaLabel="Ir para checklists"
          ctaHref="/checklists"
        />
      ) : null}

      {summary ? (
        <>
          <section className="mission-card">
            <div className="mission-card-main">
              <p className="eyebrow">Operational Readiness</p>
              <h3>{readinessLabel(summary.stats.readinessScore)}</h3>
              <p className="muted">{riskNote}</p>
              {lastUpdatedAt ? (
                <p className="muted small">Ultima atualizacao: {formatDateTime(lastUpdatedAt)}</p>
              ) : null}
            </div>
            <div className="mission-card-side">
              <p className="mission-score">{summary.stats.readinessScore}%</p>
              <Badge
                label={`Criticas abertas: ${summary.stats.incidentCriticalOpen}`}
                tone={summary.stats.incidentCriticalOpen > 0 ? "danger" : "success"}
              />
            </div>
          </section>

          <section className="grid-4">
            <StatCard
              label="Checklists"
              value={String(summary.stats.checklistTotal)}
              hint={`${summary.stats.completionRate}% de itens concluidos`}
            />
            <StatCard
              label="Ocorrencias"
              value={String(summary.stats.incidentTotal)}
              hint={`${summary.stats.incidentOpen} abertas / ${summary.stats.incidentInvestigating} em investigacao`}
            />
            <StatCard
              label="Knowledge Base"
              value={String(summary.stats.knowledgeTotal)}
              hint="Documentos tecnicos e procedimentos"
            />
            <StatCard
              label="Briefings e Notes"
              value={String(summary.stats.briefingTotal)}
              hint="Registro operacional historico"
            />
          </section>

          <section className="readiness-grid">
            <article className="list-card">
              <div className="page-header">
                <h3>Prioridades da Janela Atual</h3>
                <Badge
                  label={readinessLabel(summary.stats.readinessScore)}
                  tone={readinessTone(summary.stats.readinessScore)}
                />
              </div>

              <div className="priority-list">
                {priorities.map((item, index) => (
                  <div key={`${item.title}-${index}`} className="priority-item">
                    <div>
                      <p>{item.title}</p>
                      <p className="muted small">{item.description}</p>
                    </div>
                    <div className="priority-item-side">
                      <Badge label={item.level.toUpperCase()} tone={item.level} />
                      <Link href={item.href} className="button ghost small">
                        Abrir
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="list-card">
              <h3>Acoes Rapidas</h3>
              <p className="muted small">Atalhos para os modulos mais usados no fluxo operacional.</p>
              <div className="quick-actions" style={{ marginTop: 10 }}>
                <Link href="/incidents" className="button ghost">
                  Incident Log
                </Link>
                <Link href="/checklists" className="button ghost">
                  Checklists
                </Link>
                <Link href="/briefings" className="button ghost">
                  Briefings
                </Link>
                <Link href="/assistant" className="button ghost">
                  Assistente
                </Link>
              </div>
            </article>
          </section>

          <section className="module-grid">
            {moduleDescriptions.map((module) => (
              <article key={module.href} className="module-card">
                <h3>{module.title}</h3>
                <p className="muted">{module.description}</p>
                <Link href={module.href} className="button ghost">
                  Abrir modulo
                </Link>
              </article>
            ))}
          </section>

          <section className="list-split">
            <article className="table-card">
              <div className="page-header">
                <h3>Ocorrencias Recentes</h3>
                <Link href="/incidents" className="button ghost">
                  Ver modulo
                </Link>
              </div>

              <div className="table-scroll">
                {summary.recent.incidents.length === 0 ? (
                  <EmptyState
                    title="Sem ocorrencias recentes"
                    description="Novos registros aparecerao aqui para monitoramento rapido."
                    ctaLabel="Registrar ocorrencia"
                    ctaHref="/incidents"
                  />
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Titulo</th>
                        <th>Status</th>
                        <th>Severidade</th>
                        <th>Data</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.recent.incidents.map((incident) => (
                        <tr key={incident.id}>
                          <td>
                            <Link href={`/incidents/${incident.id}`}>{incident.title}</Link>
                          </td>
                          <td>
                            <Badge label={enumLabel(incident.status)} tone={statusTone(incident.status)} />
                          </td>
                          <td>
                            <Badge label={enumLabel(incident.severity)} tone={statusTone(incident.severity)} />
                          </td>
                          <td>{formatDateTime(incident.occurredAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </article>

            <article className="table-card">
              <div className="page-header">
                <h3>Briefings Recentes</h3>
                <Link href="/briefings" className="button ghost">
                  Ver modulo
                </Link>
              </div>

              <div className="table-scroll">
                {summary.recent.briefings.length === 0 ? (
                  <EmptyState
                    title="Sem briefings recentes"
                    description="Use o modulo de briefing para manter historico de preparacao operacional."
                    ctaLabel="Criar briefing"
                    ctaHref="/briefings"
                  />
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Titulo</th>
                        <th>Tipo</th>
                        <th>Criado em</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.recent.briefings.map((briefing) => (
                        <tr key={briefing.id}>
                          <td>
                            <Link href={`/briefings/${briefing.id}`}>{briefing.title}</Link>
                          </td>
                          <td>
                            <Badge label={enumLabel(briefing.type)} tone={statusTone(briefing.type)} />
                          </td>
                          <td>{formatDateTime(briefing.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </article>
          </section>
        </>
      ) : null}
    </div>
  );
}
