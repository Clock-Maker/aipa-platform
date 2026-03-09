"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/auth/auth-context";
import FeedbackBanner from "@/components/ui/feedback-banner";
import PageHeader from "@/components/ui/page-header";
import Badge from "@/components/ui/badge";
import type { ApiErrorPayload } from "@/lib/contracts";
import { incidentSeverityOptions, incidentStatusOptions } from "@/lib/constants";
import { enumLabel, formatDateTime, statusTone } from "@/lib/format";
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
  observations: string;
  createdAt: string;
  updatedAt: string;
};

function normalizeIncident(payload: Incident & { observations: string | null }): Incident {
  return {
    ...payload,
    observations: payload.observations ?? "",
  };
}

export default function IncidentDetail({ id }: { id: string }) {
  const { hasPermission } = useAuthContext();
  const canDelete = hasPermission("incident:delete");

  const router = useRouter();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadIncident = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(`/api/incidents/${id}`, { cache: "no-store" });
      const data = await readJson<{ incident?: Incident } & ApiErrorPayload>(response);

      if (!response.ok || !data?.incident) {
        setError(apiErrorMessage(data, "Ocorrencia nao encontrada."));
        setIncident(null);
        return;
      }

      setIncident(normalizeIncident(data.incident as Incident & { observations: string | null }));
      setError(null);
    } catch {
      setError("Falha ao carregar ocorrencia.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadIncident();
  }, [loadIncident]);

  const onSave = async () => {
    if (!incident) {
      return;
    }

    const title = incident.title.trim();
    const category = incident.category.trim();
    const description = incident.description.trim();

    if (title.length < 3) {
      setError("Use um titulo com pelo menos 3 caracteres.");
      return;
    }

    if (category.length < 2) {
      setError("Informe uma categoria valida.");
      return;
    }

    if (description.length < 8) {
      setError("A descricao precisa ter pelo menos 8 caracteres.");
      return;
    }

    if (!incident.occurredAt) {
      setError("Data e hora da ocorrencia invalidas.");
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/incidents/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          description,
          severity: incident.severity,
          status: incident.status,
          occurredAt: incident.occurredAt,
          observations: incident.observations.trim() || null,
        }),
      });

      const data = await readJson<{ incident?: Incident } & ApiErrorPayload>(response);

      if (!response.ok || !data?.incident) {
        setError(apiErrorMessage(data, "Falha ao salvar ocorrencia."));
        return;
      }

      setIncident(normalizeIncident(data.incident as Incident & { observations: string | null }));
      setMessage("Ocorrencia atualizada com sucesso.");
    } catch {
      setError("Falha ao salvar ocorrencia.");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!canDelete) {
      setError("Seu perfil nao possui permissao para excluir ocorrencias.");
      return;
    }

    if (!window.confirm("Deseja excluir esta ocorrencia?")) {
      return;
    }

    try {
      const response = await fetch(`/api/incidents/${id}`, { method: "DELETE" });
      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao excluir ocorrencia."));
        return;
      }

      router.push("/incidents");
      router.refresh();
    } catch {
      setError("Falha ao excluir ocorrencia.");
    }
  };

  if (loading) {
    return <p className="muted">Carregando ocorrencia...</p>;
  }

  if (!incident) {
    return (
      <div className="module-surface">
        <FeedbackBanner tone="error" message={error ?? "Ocorrencia nao encontrada."} />
        <Link href="/incidents" className="button ghost">
          Voltar para ocorrencias
        </Link>
      </div>
    );
  }

  return (
    <div className="module-surface">
      <PageHeader
        title={`Ocorrencia: ${incident.title}`}
        description="Detalhamento e atualizacao de evento operacional para rastreabilidade."
        actions={
          <Link href="/incidents" className="button ghost">
            Voltar
          </Link>
        }
      />

      <FeedbackBanner tone="error" message={error} />
      <FeedbackBanner tone="success" message={message} />

      {!canDelete ? (
        <p className="permission-note">Perfil atual sem permissao de exclusao para este modulo.</p>
      ) : null}

      <section className="detail-card detail-grid">
        <div className="meta-grid">
          <div className="meta-item">
            <p className="muted small">Status</p>
            <Badge label={enumLabel(incident.status)} tone={statusTone(incident.status)} />
          </div>
          <div className="meta-item">
            <p className="muted small">Severidade</p>
            <Badge label={enumLabel(incident.severity)} tone={statusTone(incident.severity)} />
          </div>
          <div className="meta-item">
            <p className="muted small">Ocorrida em</p>
            <p>{formatDateTime(incident.occurredAt)}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Atualizada em</p>
            <p>{formatDateTime(incident.updatedAt)}</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Titulo</span>
            <input
              value={incident.title}
              onChange={(event) =>
                setIncident((prev) => (prev ? { ...prev, title: event.target.value } : prev))
              }
            />
          </label>

          <label className="field">
            <span>Categoria</span>
            <input
              value={incident.category}
              onChange={(event) =>
                setIncident((prev) => (prev ? { ...prev, category: event.target.value } : prev))
              }
            />
          </label>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Severidade</span>
            <select
              value={incident.severity}
              onChange={(event) =>
                setIncident((prev) => (prev ? { ...prev, severity: event.target.value } : prev))
              }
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
              value={incident.status}
              onChange={(event) =>
                setIncident((prev) => (prev ? { ...prev, status: event.target.value } : prev))
              }
            >
              {incidentStatusOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span>Data e hora da ocorrencia</span>
          <input
            type="datetime-local"
            value={toLocalDateTimeInput(incident.occurredAt)}
            onChange={(event) =>
              setIncident((prev) => {
                if (!prev) {
                  return prev;
                }

                const value = localInputToIso(event.target.value);
                return value ? { ...prev, occurredAt: value } : prev;
              })
            }
          />
        </label>

        <label className="field">
          <span>Descricao</span>
          <textarea
            value={incident.description}
            onChange={(event) =>
              setIncident((prev) => (prev ? { ...prev, description: event.target.value } : prev))
            }
          />
        </label>

        <label className="field">
          <span>Observacoes</span>
          <textarea
            value={incident.observations}
            onChange={(event) =>
              setIncident((prev) => (prev ? { ...prev, observations: event.target.value } : prev))
            }
          />
        </label>

        <div className="form-actions">
          <button type="button" className="button primary" onClick={onSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar alteracoes"}
          </button>
          {canDelete ? (
            <button type="button" className="button danger" onClick={onDelete}>
              Excluir ocorrencia
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
