"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/auth/auth-context";
import FeedbackBanner from "@/components/ui/feedback-banner";
import PageHeader from "@/components/ui/page-header";
import Badge from "@/components/ui/badge";
import type { ApiErrorPayload } from "@/lib/contracts";
import { noteTypeOptions } from "@/lib/constants";
import { enumLabel, formatDateTime, statusTone } from "@/lib/format";
import { apiErrorMessage, readJson } from "@/lib/http-client";
import { localInputToIso, toLocalDateTimeInput } from "@/lib/date-utils";

type Briefing = {
  id: string;
  title: string;
  type: string;
  content: string;
  flightRef: string;
  eventDate: string;
  createdAt: string;
  updatedAt: string;
  author: {
    name: string;
    email: string;
  } | null;
};

function normalizeNote(payload: Briefing & { flightRef: string | null; eventDate: string | null }): Briefing {
  return {
    ...payload,
    flightRef: payload.flightRef ?? "",
    eventDate: payload.eventDate ?? "",
  };
}

export default function BriefingDetail({ id }: { id: string }) {
  const { hasPermission } = useAuthContext();
  const canDelete = hasPermission("briefing:delete");

  const router = useRouter();
  const [note, setNote] = useState<Briefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadNote = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(`/api/briefings/${id}`, { cache: "no-store" });
      const data = await readJson<{ note?: Briefing } & ApiErrorPayload>(response);

      if (!response.ok || !data?.note) {
        setError(apiErrorMessage(data, "Registro nao encontrado."));
        setNote(null);
        return;
      }

      setNote(normalizeNote(data.note as Briefing & { flightRef: string | null; eventDate: string | null }));
      setError(null);
    } catch {
      setError("Falha ao carregar registro.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadNote();
  }, [loadNote]);

  const onSave = async () => {
    if (!note) {
      return;
    }

    const title = note.title.trim();
    const content = note.content.trim();

    if (title.length < 3) {
      setError("Use um titulo com pelo menos 3 caracteres.");
      return;
    }

    if (content.length < 8) {
      setError("O conteudo precisa ter pelo menos 8 caracteres.");
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/briefings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type: note.type,
          content,
          flightRef: note.flightRef.trim() || null,
          eventDate: note.eventDate || null,
        }),
      });

      const data = await readJson<{ note?: Briefing } & ApiErrorPayload>(response);

      if (!response.ok || !data?.note) {
        setError(apiErrorMessage(data, "Falha ao salvar registro."));
        return;
      }

      setNote(normalizeNote(data.note as Briefing & { flightRef: string | null; eventDate: string | null }));
      setMessage("Registro atualizado com sucesso.");
    } catch {
      setError("Falha ao salvar registro.");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!canDelete) {
      setError("Seu perfil nao possui permissao para excluir registros.");
      return;
    }

    if (!window.confirm("Deseja excluir este registro?")) {
      return;
    }

    try {
      const response = await fetch(`/api/briefings/${id}`, { method: "DELETE" });
      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao excluir registro."));
        return;
      }

      router.push("/briefings");
      router.refresh();
    } catch {
      setError("Falha ao excluir registro.");
    }
  };

  if (loading) {
    return <p className="muted">Carregando registro...</p>;
  }

  if (!note) {
    return (
      <div className="module-surface">
        <FeedbackBanner tone="error" message={error ?? "Registro nao encontrado."} />
        <Link href="/briefings" className="button ghost">
          Voltar para briefings
        </Link>
      </div>
    );
  }

  return (
    <div className="module-surface">
      <PageHeader
        title={`Registro: ${note.title}`}
        description="Detalhamento e edicao de briefing, nota ou observacao operacional."
        actions={
          <Link href="/briefings" className="button ghost">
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
            <p className="muted small">Tipo</p>
            <Badge label={enumLabel(note.type)} tone={statusTone(note.type)} />
          </div>
          <div className="meta-item">
            <p className="muted small">Autor</p>
            <p>{note.author?.name ?? "-"}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Criado em</p>
            <p>{formatDateTime(note.createdAt)}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Atualizado em</p>
            <p>{formatDateTime(note.updatedAt)}</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Titulo</span>
            <input
              value={note.title}
              onChange={(event) =>
                setNote((prev) => (prev ? { ...prev, title: event.target.value } : prev))
              }
            />
          </label>

          <label className="field">
            <span>Tipo</span>
            <select
              value={note.type}
              onChange={(event) =>
                setNote((prev) => (prev ? { ...prev, type: event.target.value } : prev))
              }
            >
              {noteTypeOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Referencia de voo</span>
            <input
              value={note.flightRef}
              onChange={(event) =>
                setNote((prev) => (prev ? { ...prev, flightRef: event.target.value } : prev))
              }
            />
          </label>

          <label className="field">
            <span>Data/hora do evento</span>
            <input
              type="datetime-local"
              value={toLocalDateTimeInput(note.eventDate)}
              onChange={(event) =>
                setNote((prev) => {
                  if (!prev) {
                    return prev;
                  }

                  const value = event.target.value ? localInputToIso(event.target.value) : null;
                  return { ...prev, eventDate: value ?? "" };
                })
              }
            />
          </label>
        </div>

        <label className="field">
          <span>Conteudo</span>
          <textarea
            value={note.content}
            onChange={(event) =>
              setNote((prev) => (prev ? { ...prev, content: event.target.value } : prev))
            }
            style={{ minHeight: 220 }}
          />
        </label>

        <div className="form-actions">
          <button type="button" className="button primary" onClick={onSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar alteracoes"}
          </button>
          {canDelete ? (
            <button type="button" className="button danger" onClick={onDelete}>
              Excluir registro
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
