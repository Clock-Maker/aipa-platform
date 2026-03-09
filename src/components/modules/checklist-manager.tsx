"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useAuthContext } from "@/components/auth/auth-context";
import FeedbackBanner from "@/components/ui/feedback-banner";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import PaginationControls from "@/components/ui/pagination-controls";
import Badge from "@/components/ui/badge";
import type { ApiErrorPayload, PaginationPayload } from "@/lib/contracts";
import { checklistCategoryOptions } from "@/lib/constants";
import { clipText, enumLabel, formatDateTime } from "@/lib/format";
import { apiErrorMessage, readJson } from "@/lib/http-client";

type ChecklistItem = {
  id: string;
  label: string;
  sortOrder: number;
  isCompleted: boolean;
};

type Checklist = {
  id: string;
  title: string;
  category: string;
  description: string | null;
  createdAt: string;
  items: ChecklistItem[];
};

type ChecklistListPayload = ApiErrorPayload & {
  checklists?: Checklist[];
  pagination?: PaginationPayload;
};

export default function ChecklistManager() {
  const { hasPermission } = useAuthContext();
  const canDelete = hasPermission("checklist:delete");

  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [pagination, setPagination] = useState<PaginationPayload | null>(null);
  const [page, setPage] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [queryFilter, setQueryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("PRE_FLIGHT");
  const [description, setDescription] = useState("");
  const [itemsText, setItemsText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadChecklists = useCallback(
    async (overrides?: { category?: string; q?: string; page?: number }) => {
      setLoading(true);

      try {
        const categoryValue = overrides?.category ?? categoryFilter;
        const queryValue = overrides?.q ?? queryFilter;
        const pageValue = overrides?.page ?? page;

        const params = new URLSearchParams();
        if (categoryValue) params.set("category", categoryValue);
        if (queryValue) params.set("q", queryValue);
        params.set("page", String(pageValue));

        const endpoint = `/api/checklists?${params.toString()}`;
        const response = await fetch(endpoint, { cache: "no-store" });
        const data = await readJson<ChecklistListPayload>(response);

        if (!response.ok) {
          setError(apiErrorMessage(data, "Falha ao carregar checklists."));
          return;
        }

        setChecklists(data?.checklists ?? []);
        setPagination(data?.pagination ?? null);
        setError(null);
      } catch {
        setError("Falha ao carregar checklists.");
      } finally {
        setLoading(false);
      }
    },
    [categoryFilter, page, queryFilter],
  );

  useEffect(() => {
    void loadChecklists();
  }, [loadChecklists]);

  const completionRate = useMemo(() => {
    const total = checklists.reduce((acc, checklist) => acc + checklist.items.length, 0);

    if (total === 0) {
      return 0;
    }

    const done = checklists.reduce(
      (acc, checklist) => acc + checklist.items.filter((item) => item.isCompleted).length,
      0,
    );

    return Math.round((done / total) * 100);
  }, [checklists]);

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const normalizedTitle = title.trim();
    const labels = itemsText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length >= 2);

    if (normalizedTitle.length < 3) {
      setError("Use um titulo com pelo menos 3 caracteres.");
      return;
    }

    if (labels.length === 0) {
      setError("Adicione ao menos um item valido no checklist.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/checklists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: normalizedTitle,
          category,
          description: description.trim() || null,
          items: labels.map((label, index) => ({
            label,
            sortOrder: index + 1,
            isCompleted: false,
          })),
        }),
      });

      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao criar checklist."));
        return;
      }

      setTitle("");
      setDescription("");
      setItemsText("");
      setCategory("PRE_FLIGHT");
      setSuccess("Checklist criado com sucesso.");
      setPage(1);
      await loadChecklists({ page: 1 });
    } catch {
      setError("Falha ao criar checklist.");
    } finally {
      setSubmitting(false);
    }
  };

  const onDelete = async (id: string) => {
    if (!canDelete) {
      setError("Seu perfil nao possui permissao para excluir checklists.");
      return;
    }

    const confirmed = window.confirm("Deseja remover este checklist?");

    if (!confirmed) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/checklists/${id}`, { method: "DELETE" });
      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao remover checklist."));
        return;
      }

      setSuccess("Checklist removido com sucesso.");
      await loadChecklists({ page });
    } catch {
      setError("Falha ao remover checklist.");
    }
  };

  return (
    <div className="module-surface">
      <PageHeader
        title="Gestao de Checklists"
        description="Cadastro, monitoramento e execucao de checklists operacionais por categoria."
      />

      <FeedbackBanner tone="error" message={error} />
      <FeedbackBanner tone="success" message={success} />

      {!canDelete ? (
        <p className="permission-note">Perfil atual sem permissao de exclusao para checklists.</p>
      ) : null}

      <section className="form-card">
        <h3>Novo Checklist</h3>
        <form className="stack gap-12" style={{ marginTop: 10 }} onSubmit={onCreate}>
          <div className="form-grid">
            <label className="field">
              <span>Titulo</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} required />
            </label>

            <label className="field">
              <span>Categoria</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {checklistCategoryOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            <span>Descricao</span>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Resumo da finalidade do checklist"
            />
          </label>

          <label className="field">
            <span>Itens (um por linha)</span>
            <textarea
              value={itemsText}
              onChange={(event) => setItemsText(event.target.value)}
              placeholder={`Checar combustivel\nVerificar superficies de comando\nConfirmar documentacao`}
              required
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="button primary" disabled={submitting}>
              {submitting ? "Salvando..." : "Criar checklist"}
            </button>
          </div>
        </form>
      </section>

      <section className="table-card">
        <div className="page-header">
          <h3>Checklists Cadastrados</h3>
          <div className="table-toolbar">
            <select
              value={categoryFilter}
              onChange={(event) => {
                const next = event.target.value;
                setCategoryFilter(next);
                setPage(1);
                void loadChecklists({ category: next, page: 1 });
              }}
            >
              <option value="">Todas categorias</option>
              {checklistCategoryOptions.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <input
              value={queryFilter}
              onChange={(event) => setQueryFilter(event.target.value)}
              placeholder="Buscar por titulo ou descricao"
            />

            <button
              type="button"
              className="button ghost"
              onClick={() => {
                setPage(1);
                void loadChecklists({ page: 1 });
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
                void loadChecklists({ category: "", q: "", page: 1 });
              }}
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="table-summary">
          <p className="muted small">
            {pagination ? `${pagination.total} checklists encontrados` : `${checklists.length} checklists encontrados`}
          </p>
          <Badge label={`Conclusao media: ${completionRate}%`} tone={completionRate >= 80 ? "success" : "warning"} />
        </div>

        {loading ? <p className="muted">Carregando checklists...</p> : null}

        {!loading && checklists.length === 0 ? (
          <EmptyState
            title="Nenhum checklist encontrado"
            description="Crie o primeiro checklist para iniciar o controle operacional."
            ctaLabel="Criar checklist"
            ctaHref="/checklists"
          />
        ) : null}

        {checklists.length > 0 ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Titulo</th>
                  <th>Categoria</th>
                  <th>Progresso</th>
                  <th>Criado em</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {checklists.map((checklist) => {
                  const done = checklist.items.filter((item) => item.isCompleted).length;
                  const total = checklist.items.length;
                  const tone = done === total ? "success" : done > 0 ? "warning" : "neutral";

                  return (
                    <tr key={checklist.id}>
                      <td>
                        <Link href={`/checklists/${checklist.id}`}>{checklist.title}</Link>
                        {checklist.description ? (
                          <p className="muted small" style={{ marginTop: 4 }}>
                            {clipText(checklist.description, 110)}
                          </p>
                        ) : null}
                      </td>
                      <td>{enumLabel(checklist.category)}</td>
                      <td>
                        <Badge label={`${done}/${total} concluidos`} tone={tone} />
                      </td>
                      <td>{formatDateTime(checklist.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <Link href={`/checklists/${checklist.id}`} className="button ghost small">
                            Detalhes
                          </Link>
                          {canDelete ? (
                            <button
                              type="button"
                              className="button danger small"
                              onClick={() => void onDelete(checklist.id)}
                            >
                              Excluir
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        <PaginationControls
          pagination={pagination}
          countOnPage={checklists.length}
          loading={loading}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            void loadChecklists({ page: nextPage });
          }}
        />
      </section>
    </div>
  );
}
