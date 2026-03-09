"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuthContext } from "@/components/auth/auth-context";
import Badge from "@/components/ui/badge";
import FeedbackBanner from "@/components/ui/feedback-banner";
import PageHeader from "@/components/ui/page-header";
import EmptyState from "@/components/ui/empty-state";
import PaginationControls from "@/components/ui/pagination-controls";
import type { ApiErrorPayload, PaginationPayload } from "@/lib/contracts";
import { clipText, formatDateTime } from "@/lib/format";
import { apiErrorMessage, readJson } from "@/lib/http-client";

type KnowledgeEntry = {
  id: string;
  title: string;
  category: string;
  tags: string | null;
  content: string;
  reference: string | null;
  updatedAt: string;
};

type KnowledgeIntelligenceHit = {
  id: string;
  title: string;
  category: string;
  tags: string | null;
  reference: string | null;
  updatedAt: string;
  snippet: string;
  score: number;
  matchedTerms: string[];
  href: string;
};

type KnowledgeListPayload = ApiErrorPayload & {
  entries?: KnowledgeEntry[];
  pagination?: PaginationPayload;
};

type KnowledgeIntelligencePayload = ApiErrorPayload & {
  query?: string;
  hits?: KnowledgeIntelligenceHit[];
};

const initialForm = {
  title: "",
  category: "Procedimentos",
  tags: "",
  reference: "",
  content: "",
};

export default function KnowledgeManager() {
  const { hasPermission } = useAuthContext();
  const canDelete = hasPermission("knowledge:delete");

  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [pagination, setPagination] = useState<PaginationPayload | null>(null);
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [queryFilter, setQueryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const [intelligenceQuery, setIntelligenceQuery] = useState("");
  const [intelligenceHits, setIntelligenceHits] = useState<KnowledgeIntelligenceHit[]>([]);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);
  const [intelligenceError, setIntelligenceError] = useState<string | null>(null);

  const loadEntries = useCallback(
    async (overrides: { category?: string; q?: string; page?: number } = {}) => {
      setLoading(true);

      try {
        const category = overrides.category ?? categoryFilter;
        const q = overrides.q ?? queryFilter;
        const pageValue = overrides.page ?? page;

        const params = new URLSearchParams();
        if (category) params.set("category", category);
        if (q) params.set("q", q);
        params.set("page", String(pageValue));

        const endpoint = `/api/knowledge?${params.toString()}`;
        const response = await fetch(endpoint, { cache: "no-store" });
        const data = await readJson<KnowledgeListPayload>(response);

        if (!response.ok) {
          setError(apiErrorMessage(data, "Falha ao carregar knowledge base."));
          return;
        }

        setEntries(data?.entries ?? []);
        setPagination(data?.pagination ?? null);
        setError(null);
      } catch {
        setError("Falha ao carregar knowledge base.");
      } finally {
        setLoading(false);
      }
    },
    [categoryFilter, page, queryFilter],
  );

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const runIntelligenceSearch = async () => {
    const query = intelligenceQuery.trim();

    if (query.length < 3) {
      setIntelligenceError("Informe pelo menos 3 caracteres para busca inteligente.");
      return;
    }

    setIntelligenceLoading(true);
    setIntelligenceError(null);

    try {
      const params = new URLSearchParams({ q: query, limit: "6" });
      const response = await fetch(`/api/intelligence/knowledge-search?${params.toString()}`, {
        cache: "no-store",
      });

      const data = await readJson<KnowledgeIntelligencePayload>(response);

      if (!response.ok) {
        setIntelligenceError(apiErrorMessage(data, "Falha ao executar busca inteligente."));
        return;
      }

      setIntelligenceHits(data?.hits ?? []);
    } catch {
      setIntelligenceError("Falha ao executar busca inteligente.");
    } finally {
      setIntelligenceLoading(false);
    }
  };

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const title = form.title.trim();
    const category = form.category.trim();
    const content = form.content.trim();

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

    if (content.length < 8) {
      setError("O conteudo precisa ter pelo menos 8 caracteres.");
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          tags: form.tags.trim() || null,
          reference: form.reference.trim() || null,
          content,
        }),
      });

      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao criar documento."));
        return;
      }

      setForm(initialForm);
      setSuccess("Documento criado com sucesso.");
      setPage(1);
      await loadEntries({ page: 1 });
    } catch {
      setError("Falha ao criar documento.");
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!canDelete) {
      setError("Seu perfil nao possui permissao para excluir documentos.");
      return;
    }

    if (!window.confirm("Deseja excluir este documento?")) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/knowledge/${id}`, { method: "DELETE" });
      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao excluir documento."));
        return;
      }

      setSuccess("Documento excluido com sucesso.");
      await loadEntries({ page });
    } catch {
      setError("Falha ao excluir documento.");
    }
  };

  return (
    <div className="module-surface">
      <PageHeader
        title="Knowledge Base"
        description="Biblioteca tecnica para procedimentos, referencias e notas operacionais de apoio a decisao."
      />

      <FeedbackBanner tone="error" message={error} />
      <FeedbackBanner tone="success" message={success} />

      {!canDelete ? (
        <p className="permission-note">Perfil atual sem permissao de exclusao para knowledge base.</p>
      ) : null}

      <section className="list-card">
        <div className="page-header">
          <h3>Busca Inteligente</h3>
          <Badge label="Intelligence Layer v1" tone="success" />
        </div>
        <p className="muted small" style={{ marginTop: 6 }}>
          Recuperacao contextual por relevancia semantica leve para acelerar consulta tecnica.
        </p>

        <div className="table-toolbar" style={{ marginTop: 12, justifyContent: "flex-start" }}>
          <input
            value={intelligenceQuery}
            onChange={(event) => setIntelligenceQuery(event.target.value)}
            placeholder="Ex.: meteo degradada, alternado, briefing de saida"
          />
          <button type="button" className="button primary" onClick={() => void runIntelligenceSearch()}>
            Buscar inteligencia
          </button>
          <button
            type="button"
            className="button ghost small"
            onClick={() => {
              setIntelligenceQuery("");
              setIntelligenceHits([]);
              setIntelligenceError(null);
            }}
          >
            Limpar
          </button>
        </div>

        <FeedbackBanner tone="error" message={intelligenceError} />

        {intelligenceLoading ? <p className="muted">Processando busca inteligente...</p> : null}

        {!intelligenceLoading && intelligenceHits.length > 0 ? (
          <div className="intelligence-grid" style={{ marginTop: 10 }}>
            {intelligenceHits.map((hit) => (
              <article key={hit.id} className="intelligence-card">
                <div className="page-header">
                  <h4>
                    <Link href={hit.href}>{hit.title}</Link>
                  </h4>
                  <Badge label={`Score ${hit.score}`} tone="warning" />
                </div>
                <p className="muted small">{hit.category}</p>
                <p className="muted" style={{ marginTop: 6 }}>
                  {clipText(hit.snippet, 190)}
                </p>
                <p className="muted small" style={{ marginTop: 8 }}>
                  Termos: {hit.matchedTerms.length > 0 ? hit.matchedTerms.join(", ") : "sem termos explicitos"}
                </p>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      <section className="form-card">
        <h3>Novo Documento Tecnico</h3>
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
              <span>Categoria</span>
              <input
                value={form.category}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
                required
              />
            </label>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Tags (opcional)</span>
              <input
                value={form.tags}
                onChange={(event) => setForm((prev) => ({ ...prev, tags: event.target.value }))}
                placeholder="briefing, qrh, procedimento"
              />
            </label>

            <label className="field">
              <span>Referencia (opcional)</span>
              <input
                value={form.reference}
                onChange={(event) => setForm((prev) => ({ ...prev, reference: event.target.value }))}
                placeholder="SOP OPS-12"
              />
            </label>
          </div>

          <label className="field">
            <span>Conteudo</span>
            <textarea
              value={form.content}
              onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
              placeholder="Resumo tecnico, passos e observacoes relevantes"
              required
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="button primary" disabled={submitting}>
              {submitting ? "Salvando..." : "Adicionar documento"}
            </button>
          </div>
        </form>
      </section>

      <section className="table-card">
        <div className="page-header">
          <h3>Documentos Cadastrados</h3>
          <div className="table-toolbar">
            <input
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              placeholder="Filtrar por categoria"
            />

            <input
              value={queryFilter}
              onChange={(event) => setQueryFilter(event.target.value)}
              placeholder="Buscar em titulo, tags, referencia ou conteudo"
            />

            <button
              type="button"
              className="button ghost"
              onClick={() => {
                setPage(1);
                void loadEntries({ page: 1 });
              }}
            >
              Aplicar
            </button>

            <button
              type="button"
              className="button ghost small"
              onClick={() => {
                setCategoryFilter("");
                setQueryFilter("");
                setPage(1);
                void loadEntries({ category: "", q: "", page: 1 });
              }}
            >
              Limpar
            </button>
          </div>
        </div>

        <p className="muted small">
          {pagination ? `${pagination.total} documentos encontrados` : `${entries.length} documentos encontrados`}
        </p>

        {loading ? <p className="muted">Carregando documentos...</p> : null}

        {!loading && entries.length === 0 ? (
          <EmptyState
            title="Nenhum documento encontrado"
            description="Cadastre conhecimento tecnico para consolidar o acervo operacional."
            ctaLabel="Adicionar documento"
            ctaHref="/knowledge"
          />
        ) : null}

        {entries.length > 0 ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Titulo</th>
                  <th>Categoria</th>
                  <th>Tags</th>
                  <th>Atualizado</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <Link href={`/knowledge/${entry.id}`}>{entry.title}</Link>
                      <p className="muted small" style={{ marginTop: 4 }}>
                        {clipText(entry.reference ?? "Sem referencia", 90)}
                      </p>
                    </td>
                    <td>{entry.category}</td>
                    <td>{entry.tags ? clipText(entry.tags, 80) : "-"}</td>
                    <td>{formatDateTime(entry.updatedAt)}</td>
                    <td>
                      <div className="table-actions">
                        <Link href={`/knowledge/${entry.id}`} className="button ghost small">
                          Detalhes
                        </Link>
                        {canDelete ? (
                          <button
                            type="button"
                            className="button danger small"
                            onClick={() => void onDelete(entry.id)}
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
          countOnPage={entries.length}
          loading={loading}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            void loadEntries({ page: nextPage });
          }}
        />
      </section>
    </div>
  );
}
