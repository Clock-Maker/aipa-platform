"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuthContext } from "@/components/auth/auth-context";
import FeedbackBanner from "@/components/ui/feedback-banner";
import PageHeader from "@/components/ui/page-header";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import PaginationControls from "@/components/ui/pagination-controls";
import type { ApiErrorPayload, PaginationPayload } from "@/lib/contracts";
import { incidentSeverityOptions, incidentStatusOptions } from "@/lib/constants";
import { clipText, enumLabel, formatDateTime, statusTone } from "@/lib/format";
import { apiErrorMessage, readJson } from "@/lib/http-client";
import { localInputToIso, toLocalDateTimeInput } from "@/lib/date-utils";

type Incident = {
  id: string;
  title: string;
  category: string;
  description: string;
  severity: string;
  status: string;
  occurredAt: string;
  observations: string | null;
};

type IncidentListPayload = ApiErrorPayload & {
  incidents?: Incident[];
  pagination?: PaginationPayload;
};

function initialIncidentForm() {
  return {
    title: "",
    category: "",
    description: "",
    severity: "MEDIUM",
    status: "OPEN",
    occurredAt: toLocalDateTimeInput(new Date()),
    observations: "",
  };
}

export default function IncidentManager() {
  const { hasPermission } = useAuthContext();
  const canDelete = hasPermission("incident:delete");

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [pagination, setPagination] = useState<PaginationPayload | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [queryFilter, setQueryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState(initialIncidentForm);
  const [submitting, setSubmitting] = useState(false);

  const loadIncidents = useCallback(
    async (
      overrides: {
        status?: string;
        severity?: string;
        q?: string;
        page?: number;
      } = {},
    ) => {
      setLoading(true);

      try {
        const status = overrides.status ?? statusFilter;
        const severity = overrides.severity ?? severityFilter;
        const q = overrides.q ?? queryFilter;
        const pageValue = overrides.page ?? page;

        const params = new URLSearchParams();
        if (status) params.set("status", status);
        if (severity) params.set("severity", severity);
        if (q) params.set("q", q);
        params.set("page", String(pageValue));

        const endpoint = `/api/incidents?${params.toString()}`;
        const response = await fetch(endpoint, { cache: "no-store" });
        const data = await readJson<IncidentListPayload>(response);

        if (!response.ok) {
          setError(apiErrorMessage(data, "Falha ao carregar ocorrencias."));
          return;
        }

        setIncidents(data?.incidents ?? []);
        setPagination(data?.pagination ?? null);
        setError(null);
      } catch {
        setError("Falha ao carregar ocorrencias.");
      } finally {
        setLoading(false);
      }
    },
    [page, queryFilter, severityFilter, statusFilter],
  );

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  const openTotal = useMemo(
    () => incidents.filter((incident) => incident.status === "OPEN").length,
    [incidents],
  );

  const criticalTotal = useMemo(
    () =>
      incidents.filter(
        (incident) =>
          incident.severity === "CRITICAL" &&
          (incident.status === "OPEN" || incident.status === "INVESTIGATING"),
      ).length,
    [incidents],
  );

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const title = form.title.trim();
    const category = form.category.trim();
    const description = form.description.trim();
    const occurredAt = localInputToIso(form.occurredAt);

    if (title.length < 3) {
      setError("Use um titulo com pelo menos 3 caracteres.");
      setSubmitting(false);
      return;
    }

    if (category.length < 2) {
      setError("Informe uma categoria valida.");
      setSubmitting(false);
      return;
    }

    if (description.length < 8) {
      setError("A descricao precisa ter pelo menos 8 caracteres.");
      setSubmitting(false);
      return;
    }

    if (!occurredAt) {
      setError("Informe data e hora validas para a ocorrencia.");
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          description,
          severity: form.severity,
          status: form.status,
          occurredAt,
          observations: form.observations.trim() || null,
        }),
      });

      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao criar ocorrencia."));
        return;
      }

      setForm(initialIncidentForm());
      setSuccess("Ocorrencia registrada com sucesso.");
      setPage(1);
      await loadIncidents({ page: 1 });
    } catch {
      setError("Falha ao criar ocorrencia.");
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!canDelete) {
      setError("Seu perfil nao possui permissao para excluir ocorrencias.");
      return;
    }

    if (!window.confirm("Deseja excluir esta ocorrencia?")) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/incidents/${id}`, { method: "DELETE" });
      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao excluir ocorrencia."));
        return;
      }

      setSuccess("Ocorrencia excluida com sucesso.");
      await loadIncidents({ page });
    } catch {
      setError("Falha ao excluir ocorrencia.");
    }
  };

  return (
    <div className="module-surface">
      <PageHeader
        title="Incident Log"
        description="Registro de ocorrencias com severidade, status e rastreabilidade para apoio operacional."
      />

      <FeedbackBanner tone="error" message={error} />
      <FeedbackBanner tone="success" message={success} />

      {!canDelete ? (
        <p className="permission-note">Perfil atual sem permissao de exclusao para ocorrencias.</p>
      ) : null}

      <section className="form-card">
        <div className="page-header">
          <h3>Nova Ocorrencia</h3>
          <Badge label={`${openTotal} abertas`} tone={openTotal > 0 ? "warning" : "success"} />
        </div>

        <form className="stack gap-12" style={{ marginTop: 10 }} onSubmit={onCreate}>
          <div className="form-grid">
            <label className="field">
              <span>Titulo</span>
              <input
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Ex.: Desvio de procedimento em taxi"
                required
              />
            </label>

            <label className="field">
              <span>Categoria</span>
              <input
                value={form.category}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
                placeholder="Operacoes, Motor, Solo"
                required
              />
            </label>
          </div>

          <label className="field">
            <span>Descricao</span>
            <textarea
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              placeholder="Contexto tecnico, impacto e acoes adotadas"
              required
            />
          </label>

          <div className="form-grid">
            <label className="field">
              <span>Severidade</span>
              <select
                value={form.severity}
                onChange={(event) => setForm((prev) => ({ ...prev, severity: event.target.value }))}
              >
                {incidentSeverityOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Status</span>
              <select
                value={form.status}
                onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
              >
                {incidentStatusOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Data e hora</span>
              <input
                type="datetime-local"
                value={form.occurredAt}
                onChange={(event) => setForm((prev) => ({ ...prev, occurredAt: event.target.value }))}
                required
              />
            </label>

            <label className="field">
              <span>Observacoes (opcional)</span>
              <input
                value={form.observations}
                onChange={(event) => setForm((prev) => ({ ...prev, observations: event.target.value }))}
                placeholder="Complementos tecnicos"
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="button primary" disabled={submitting}>
              {submitting ? "Salvando..." : "Registrar ocorrencia"}
            </button>
          </div>
        </form>
      </section>

      <section className="table-card">
        <div className="page-header">
          <h3>Ocorrencias Registradas</h3>
          <div className="table-toolbar">
            <select
              value={statusFilter}
              onChange={(event) => {
                const next = event.target.value;
                setStatusFilter(next);
                setPage(1);
                void loadIncidents({ status: next, page: 1 });
              }}
            >
              <option value="">Todos status</option>
              {incidentStatusOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <select
              value={severityFilter}
              onChange={(event) => {
                const next = event.target.value;
                setSeverityFilter(next);
                setPage(1);
                void loadIncidents({ severity: next, page: 1 });
              }}
            >
              <option value="">Todas severidades</option>
              {incidentSeverityOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <input
              value={queryFilter}
              onChange={(event) => setQueryFilter(event.target.value)}
              placeholder="Buscar por titulo, categoria ou descricao"
            />

            <button
              type="button"
              className="button ghost"
              onClick={() => {
                setPage(1);
                void loadIncidents({ q: queryFilter, page: 1 });
              }}
            >
              Aplicar
            </button>

            <button
              type="button"
              className="button ghost small"
              onClick={() => {
                setStatusFilter("");
                setSeverityFilter("");
                setQueryFilter("");
                setPage(1);
                void loadIncidents({ status: "", severity: "", q: "", page: 1 });
              }}
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="table-summary">
          <p className="muted small">
            {pagination ? `${pagination.total} registros encontrados` : `${incidents.length} registros encontrados`}
          </p>
          <Badge label={`Criticas ativas: ${criticalTotal}`} tone={criticalTotal > 0 ? "danger" : "success"} />
        </div>

        {loading ? <p className="muted">Carregando ocorrencias...</p> : null}

        {!loading && incidents.length === 0 ? (
          <EmptyState
            title="Nenhuma ocorrencia encontrada"
            description="Use filtros diferentes ou registre uma nova ocorrencia para iniciar a trilha operacional."
            ctaLabel="Registrar ocorrencia"
            ctaHref="/incidents"
          />
        ) : null}

        {incidents.length > 0 ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Titulo</th>
                  <th>Categoria</th>
                  <th>Status</th>
                  <th>Severidade</th>
                  <th>Data</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((incident) => (
                  <tr key={incident.id}>
                    <td>
                      <Link href={`/incidents/${incident.id}`}>{incident.title}</Link>
                      <p className="muted small" style={{ marginTop: 4 }}>
                        {clipText(incident.description, 110)}
                      </p>
                    </td>
                    <td>{incident.category}</td>
                    <td>
                      <Badge label={enumLabel(incident.status)} tone={statusTone(incident.status)} />
                    </td>
                    <td>
                      <Badge label={enumLabel(incident.severity)} tone={statusTone(incident.severity)} />
                    </td>
                    <td>{formatDateTime(incident.occurredAt)}</td>
                    <td>
                      <div className="table-actions">
                        <Link href={`/incidents/${incident.id}`} className="button ghost small">
                          Detalhes
                        </Link>
                        {canDelete ? (
                          <button
                            type="button"
                            className="button danger small"
                            onClick={() => void onDelete(incident.id)}
                          >
                            Excluir
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <PaginationControls
          pagination={pagination}
          countOnPage={incidents.length}
          loading={loading}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            void loadIncidents({ page: nextPage });
          }}
        />
      </section>
    </div>
  );
}
