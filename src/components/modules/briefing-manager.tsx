"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuthContext } from "@/components/auth/auth-context";
import FeedbackBanner from "@/components/ui/feedback-banner";
import PageHeader from "@/components/ui/page-header";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import PaginationControls from "@/components/ui/pagination-controls";
import type { ApiErrorPayload, PaginationPayload } from "@/lib/contracts";
import { noteTypeOptions } from "@/lib/constants";
import { clipText, enumLabel, formatDateTime, statusTone } from "@/lib/format";
import { apiErrorMessage, readJson } from "@/lib/http-client";
import { localInputToIso, toLocalDateTimeInput } from "@/lib/date-utils";

type Briefing = {
  id: string;
  title: string;
  type: string;
  content: string;
  flightRef: string | null;
  eventDate: string | null;
  createdAt: string;
  author: {
    name: string;
    email: string;
  } | null;
};

type BriefingListPayload = ApiErrorPayload & {
  notes?: Briefing[];
  pagination?: PaginationPayload;
};

const initialForm = {
  title: "",
  type: "BRIEFING",
  flightRef: "",
  eventDate: toLocalDateTimeInput(new Date()),
  content: "",
};

export default function BriefingManager() {
  const { hasPermission } = useAuthContext();
  const canDelete = hasPermission("briefing:delete");

  const [notes, setNotes] = useState<Briefing[]>([]);
  const [pagination, setPagination] = useState<PaginationPayload | null>(null);
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState("");
  const [queryFilter, setQueryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const loadNotes = useCallback(
    async (overrides: { type?: string; q?: string; page?: number } = {}) => {
      setLoading(true);

      try {
        const type = overrides.type ?? typeFilter;
        const q = overrides.q ?? queryFilter;
        const pageValue = overrides.page ?? page;

        const params = new URLSearchParams();
        if (type) params.set("type", type);
        if (q) params.set("q", q);
        params.set("page", String(pageValue));

        const endpoint = `/api/briefings?${params.toString()}`;
        const response = await fetch(endpoint, { cache: "no-store" });
        const data = await readJson<BriefingListPayload>(response);

        if (!response.ok) {
          setError(apiErrorMessage(data, "Falha ao carregar briefings e notas."));
          return;
        }

        setNotes(data?.notes ?? []);
        setPagination(data?.pagination ?? null);
        setError(null);
      } catch {
        setError("Falha ao carregar briefings e notas.");
      } finally {
        setLoading(false);
      }
    },
    [page, queryFilter, typeFilter],
  );

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const title = form.title.trim();
    const content = form.content.trim();
    const eventDate = form.eventDate ? localInputToIso(form.eventDate) : null;

    if (title.length < 3) {
      setError("Use um titulo com pelo menos 3 caracteres.");
      setSubmitting(false);
      return;
    }

    if (content.length < 8) {
      setError("O conteudo precisa ter pelo menos 8 caracteres.");
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/briefings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type: form.type,
          content,
          flightRef: form.flightRef.trim() || null,
          eventDate,
        }),
      });

      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao criar registro."));
        return;
      }

      setForm({ ...initialForm, eventDate: toLocalDateTimeInput(new Date()) });
      setSuccess("Registro criado com sucesso.");
      setPage(1);
      await loadNotes({ page: 1 });
    } catch {
      setError("Falha ao criar registro.");
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!canDelete) {
      setError("Seu perfil nao possui permissao para excluir registros.");
      return;
    }

    if (!window.confirm("Deseja excluir este registro?")) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/briefings/${id}`, { method: "DELETE" });
      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao excluir registro."));
        return;
      }

      setSuccess("Registro excluido com sucesso.");
      await loadNotes({ page });
    } catch {
      setError("Falha ao excluir registro.");
    }
  };

  return (
    <div className="module-surface">
      <PageHeader
        title="Briefings e Notes"
        description="Registro de briefings, notas e observacoes para preservar contexto operacional."
      />

      <FeedbackBanner tone="error" message={error} />
      <FeedbackBanner tone="success" message={success} />

      {!canDelete ? (
        <p className="permission-note">Perfil atual sem permissao de exclusao para registros de briefing.</p>
      ) : null}

      <section className="form-card">
        <h3>Novo Registro Operacional</h3>
        <form className="stack gap-12" style={{ marginTop: 10 }} onSubmit={onCreate}>
          <div className="form-grid">
            <label className="field">
              <span>Titulo</span>
              <input
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                required
              />
            </label>

            <label className="field">
              <span>Tipo</span>
              <select
                value={form.type}
                onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}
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
              <span>Referencia de voo (opcional)</span>
              <input
                value={form.flightRef}
                onChange={(event) => setForm((prev) => ({ ...prev, flightRef: event.target.value }))}
                placeholder="AIP-231"
              />
            </label>

            <label className="field">
              <span>Data/hora do evento (opcional)</span>
              <input
                type="datetime-local"
                value={form.eventDate}
                onChange={(event) => setForm((prev) => ({ ...prev, eventDate: event.target.value }))}
              />
            </label>
          </div>

          <label className="field">
            <span>Conteudo</span>
            <textarea
              value={form.content}
              onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
              required
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="button primary" disabled={submitting}>
              {submitting ? "Salvando..." : "Registrar"}
            </button>
          </div>
        </form>
      </section>

      <section className="table-card">
        <div className="page-header">
          <h3>Registros</h3>
          <div className="table-toolbar">
            <select
              value={typeFilter}
              onChange={(event) => {
                const next = event.target.value;
                setTypeFilter(next);
                setPage(1);
                void loadNotes({ type: next, page: 1 });
              }}
            >
              <option value="">Todos tipos</option>
              {noteTypeOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <input
              value={queryFilter}
              onChange={(event) => setQueryFilter(event.target.value)}
              placeholder="Buscar em titulo, conteudo ou referencia"
            />

            <button
              type="button"
              className="button ghost"
              onClick={() => {
                setPage(1);
                void loadNotes({ page: 1 });
              }}
            >
              Aplicar
            </button>

            <button
              type="button"
              className="button ghost small"
              onClick={() => {
                setTypeFilter("");
                setQueryFilter("");
                setPage(1);
                void loadNotes({ type: "", q: "", page: 1 });
              }}
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="table-summary">
          <p className="muted small">
            {pagination ? `${pagination.total} registros encontrados` : `${notes.length} registros encontrados`}
          </p>
          <Badge label={`Pagina atual: ${pagination?.page ?? 1}`} tone="neutral" />
        </div>

        {loading ? <p className="muted">Carregando registros...</p> : null}

        {!loading && notes.length === 0 ? (
          <EmptyState
            title="Nenhum registro encontrado"
            description="Crie um briefing ou nota para construir historico operacional reutilizavel."
            ctaLabel="Criar registro"
            ctaHref="/briefings"
          />
        ) : null}

        {notes.length > 0 ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Titulo</th>
                  <th>Tipo</th>
                  <th>Evento</th>
                  <th>Autor</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {notes.map((note) => (
                  <tr key={note.id}>
                    <td>
                      <Link href={`/briefings/${note.id}`}>{note.title}</Link>
                      <p className="muted small" style={{ marginTop: 4 }}>
                        {clipText(note.flightRef ?? "Sem referencia de voo", 90)}
                      </p>
                    </td>
                    <td>
                      <Badge label={enumLabel(note.type)} tone={statusTone(note.type)} />
                    </td>
                    <td>{note.eventDate ? formatDateTime(note.eventDate) : "-"}</td>
                    <td>{note.author?.name ?? "-"}</td>
                    <td>
                      <div className="table-actions">
                        <Link href={`/briefings/${note.id}`} className="button ghost small">
                          Detalhes
                        </Link>
                        {canDelete ? (
                          <button
                            type="button"
                            className="button danger small"
                            onClick={() => void onDelete(note.id)}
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
          countOnPage={notes.length}
          loading={loading}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            void loadNotes({ page: nextPage });
          }}
        />
      </section>
    </div>
  );
}
