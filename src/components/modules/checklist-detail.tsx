"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthContext } from "@/components/auth/auth-context";
import FeedbackBanner from "@/components/ui/feedback-banner";
import PageHeader from "@/components/ui/page-header";
import Badge from "@/components/ui/badge";
import type { ApiErrorPayload } from "@/lib/contracts";
import { checklistCategoryOptions } from "@/lib/constants";
import { enumLabel, formatDateTime } from "@/lib/format";
import { apiErrorMessage, readJson } from "@/lib/http-client";

type ChecklistItemState = {
  id?: string;
  label: string;
  isCompleted: boolean;
  note: string;
};

type ChecklistState = {
  id: string;
  title: string;
  category: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  items: ChecklistItemState[];
};

type ChecklistApiItem = {
  id: string;
  label: string;
  isCompleted: boolean;
  note: string | null;
};

type ChecklistApiPayload = {
  id: string;
  title: string;
  category: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  items: ChecklistApiItem[];
};

function normalizeChecklist(payload: ChecklistApiPayload): ChecklistState {
  return {
    id: payload.id,
    title: payload.title,
    category: payload.category,
    description: payload.description ?? "",
    createdAt: payload.createdAt,
    updatedAt: payload.updatedAt,
    items: payload.items.map((item) => ({
      id: item.id,
      label: item.label,
      isCompleted: item.isCompleted,
      note: item.note ?? "",
    })),
  };
}

export default function ChecklistDetail({ id }: { id: string }) {
  const { hasPermission } = useAuthContext();
  const canDelete = hasPermission("checklist:delete");

  const router = useRouter();
  const [checklist, setChecklist] = useState<ChecklistState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const completedSummary = useMemo(() => {
    if (!checklist) {
      return "0/0";
    }

    const done = checklist.items.filter((item) => item.isCompleted).length;
    return `${done}/${checklist.items.length}`;
  }, [checklist]);

  const completionTone = useMemo(() => {
    if (!checklist || checklist.items.length === 0) {
      return "neutral" as const;
    }

    const done = checklist.items.filter((item) => item.isCompleted).length;

    if (done === checklist.items.length) {
      return "success" as const;
    }

    if (done > 0) {
      return "warning" as const;
    }

    return "neutral" as const;
  }, [checklist]);

  const loadChecklist = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(`/api/checklists/${id}`, { cache: "no-store" });
      const data = await readJson<{ checklist?: ChecklistApiPayload } & ApiErrorPayload>(response);

      if (!response.ok || !data?.checklist) {
        setError(apiErrorMessage(data, "Checklist nao encontrado."));
        setChecklist(null);
        return;
      }

      setChecklist(normalizeChecklist(data.checklist));
      setError(null);
    } catch {
      setError("Falha ao carregar checklist.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadChecklist();
  }, [loadChecklist]);

  const updateItem = (index: number, patch: Partial<ChecklistItemState>) => {
    setChecklist((prev) => {
      if (!prev) {
        return prev;
      }

      const nextItems = [...prev.items];
      nextItems[index] = { ...nextItems[index], ...patch };
      return { ...prev, items: nextItems };
    });
  };

  const addItem = () => {
    setChecklist((prev) =>
      prev
        ? {
            ...prev,
            items: [...prev.items, { label: "", isCompleted: false, note: "" }],
          }
        : prev,
    );
  };

  const removeItem = (index: number) => {
    setChecklist((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.filter((_, itemIndex) => itemIndex !== index),
          }
        : prev,
    );
  };

  const onSave = async () => {
    if (!checklist) {
      return;
    }

    const title = checklist.title.trim();

    if (title.length < 3) {
      setError("Use um titulo com pelo menos 3 caracteres.");
      return;
    }

    const normalizedItems = checklist.items
      .map((item) => ({ ...item, label: item.label.trim() }))
      .filter((item) => item.label.length >= 2);

    if (normalizedItems.length === 0) {
      setError("Mantenha ao menos um item valido no checklist.");
      return;
    }

    setError(null);
    setMessage(null);
    setSaving(true);

    try {
      const response = await fetch(`/api/checklists/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category: checklist.category,
          description: checklist.description.trim() || null,
          items: normalizedItems.map((item, index) => ({
            id: item.id,
            label: item.label,
            sortOrder: index + 1,
            isCompleted: item.isCompleted,
            note: item.note.trim() || null,
          })),
        }),
      });

      const data = await readJson<{ checklist?: ChecklistApiPayload } & ApiErrorPayload>(response);

      if (!response.ok || !data?.checklist) {
        setError(apiErrorMessage(data, "Falha ao salvar checklist."));
        return;
      }

      setChecklist(normalizeChecklist(data.checklist));
      setMessage("Checklist atualizado com sucesso.");
    } catch {
      setError("Falha ao salvar checklist.");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!canDelete) {
      setError("Seu perfil nao possui permissao para excluir checklists.");
      return;
    }

    const confirmed = window.confirm("Deseja excluir este checklist? Esta acao nao pode ser desfeita.");

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(`/api/checklists/${id}`, { method: "DELETE" });
      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao excluir checklist."));
        return;
      }

      router.push("/checklists");
      router.refresh();
    } catch {
      setError("Falha ao excluir checklist.");
    }
  };

  if (loading) {
    return <p className="muted">Carregando checklist...</p>;
  }

  if (!checklist) {
    return (
      <div className="module-surface">
        <FeedbackBanner tone="error" message={error ?? "Checklist nao encontrado."} />
        <Link href="/checklists" className="button ghost">
          Voltar para checklists
        </Link>
      </div>
    );
  }

  return (
    <div className="module-surface">
      <PageHeader
        title={`Checklist: ${checklist.title}`}
        description="Atualize o checklist e registre progresso dos itens para rastreabilidade operacional."
        actions={
          <Link href="/checklists" className="button ghost">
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
            <p className="muted small">Categoria</p>
            <p>{enumLabel(checklist.category)}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Progresso</p>
            <p>{completedSummary}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Criado em</p>
            <p>{formatDateTime(checklist.createdAt)}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Atualizado em</p>
            <p>{formatDateTime(checklist.updatedAt)}</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Titulo</span>
            <input
              value={checklist.title}
              onChange={(event) =>
                setChecklist((prev) => (prev ? { ...prev, title: event.target.value } : prev))
              }
            />
          </label>

          <label className="field">
            <span>Categoria</span>
            <select
              value={checklist.category}
              onChange={(event) =>
                setChecklist((prev) => (prev ? { ...prev, category: event.target.value } : prev))
              }
            >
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
          <textarea
            value={checklist.description}
            onChange={(event) =>
              setChecklist((prev) => (prev ? { ...prev, description: event.target.value } : prev))
            }
          />
        </label>

        <div>
          <div className="page-header">
            <h3>Itens do Checklist</h3>
            <button type="button" className="button ghost" onClick={addItem}>
              Adicionar item
            </button>
          </div>

          <div style={{ marginTop: 10 }}>
            {checklist.items.map((item, index) => (
              <div
                key={`${item.id ?? "new"}-${index}`}
                className={`checklist-item ${item.isCompleted ? "done" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={item.isCompleted}
                  onChange={(event) => updateItem(index, { isCompleted: event.target.checked })}
                />

                <div className="stack gap-12">
                  <input
                    value={item.label}
                    placeholder={`Item ${index + 1}`}
                    onChange={(event) => updateItem(index, { label: event.target.value })}
                  />
                  <input
                    value={item.note}
                    placeholder="Nota opcional do item"
                    onChange={(event) => updateItem(index, { note: event.target.value })}
                  />
                  <div>
                    <button type="button" className="button danger small" onClick={() => removeItem(index)}>
                      Remover item
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="form-actions">
          <Badge label={`Progresso atual: ${completedSummary}`} tone={completionTone} />
          <button type="button" className="button primary" onClick={onSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar alteracoes"}
          </button>
          {canDelete ? (
            <button type="button" className="button danger" onClick={onDelete}>
              Excluir checklist
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
