"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/auth/auth-context";
import FeedbackBanner from "@/components/ui/feedback-banner";
import PageHeader from "@/components/ui/page-header";
import type { ApiErrorPayload } from "@/lib/contracts";
import { formatDateTime } from "@/lib/format";
import { apiErrorMessage, readJson } from "@/lib/http-client";

type KnowledgeEntry = {
  id: string;
  title: string;
  category: string;
  tags: string;
  content: string;
  reference: string;
  createdAt: string;
  updatedAt: string;
};

function normalizeEntry(payload: KnowledgeEntry & { tags: string | null; reference: string | null }): KnowledgeEntry {
  return {
    ...payload,
    tags: payload.tags ?? "",
    reference: payload.reference ?? "",
  };
}

export default function KnowledgeDetail({ id }: { id: string }) {
  const { hasPermission } = useAuthContext();
  const canDelete = hasPermission("knowledge:delete");

  const router = useRouter();
  const [entry, setEntry] = useState<KnowledgeEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadEntry = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(`/api/knowledge/${id}`, { cache: "no-store" });
      const data = await readJson<{ entry?: KnowledgeEntry } & ApiErrorPayload>(response);

      if (!response.ok || !data?.entry) {
        setError(apiErrorMessage(data, "Documento nao encontrado."));
        setEntry(null);
        return;
      }

      setEntry(normalizeEntry(data.entry as KnowledgeEntry & { tags: string | null; reference: string | null }));
      setError(null);
    } catch {
      setError("Falha ao carregar documento.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEntry();
  }, [loadEntry]);

  const onSave = async () => {
    if (!entry) {
      return;
    }

    const title = entry.title.trim();
    const category = entry.category.trim();
    const content = entry.content.trim();

    if (title.length < 3) {
      setError("Use um titulo com pelo menos 3 caracteres.");
      return;
    }

    if (category.length < 2) {
      setError("Informe uma categoria valida.");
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
      const response = await fetch(`/api/knowledge/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          tags: entry.tags.trim() || null,
          content,
          reference: entry.reference.trim() || null,
        }),
      });

      const data = await readJson<{ entry?: KnowledgeEntry } & ApiErrorPayload>(response);

      if (!response.ok || !data?.entry) {
        setError(apiErrorMessage(data, "Falha ao salvar documento."));
        return;
      }

      setEntry(normalizeEntry(data.entry as KnowledgeEntry & { tags: string | null; reference: string | null }));
      setMessage("Documento atualizado com sucesso.");
    } catch {
      setError("Falha ao salvar documento.");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!canDelete) {
      setError("Seu perfil nao possui permissao para excluir documentos.");
      return;
    }

    if (!window.confirm("Deseja excluir este documento?")) {
      return;
    }

    try {
      const response = await fetch(`/api/knowledge/${id}`, { method: "DELETE" });
      const data = await readJson<ApiErrorPayload>(response);

      if (!response.ok) {
        setError(apiErrorMessage(data, "Falha ao excluir documento."));
        return;
      }

      router.push("/knowledge");
      router.refresh();
    } catch {
      setError("Falha ao excluir documento.");
    }
  };

  if (loading) {
    return <p className="muted">Carregando documento...</p>;
  }

  if (!entry) {
    return (
      <div className="module-surface">
        <FeedbackBanner tone="error" message={error ?? "Documento nao encontrado."} />
        <Link href="/knowledge" className="button ghost">
          Voltar para knowledge base
        </Link>
      </div>
    );
  }

  return (
    <div className="module-surface">
      <PageHeader
        title={`Knowledge: ${entry.title}`}
        description="Edicao de documentacao e referencias tecnicas da base de conhecimento."
        actions={
          <Link href="/knowledge" className="button ghost">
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
            <p>{entry.category}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Tags</p>
            <p>{entry.tags || "Sem tags"}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Criado em</p>
            <p>{formatDateTime(entry.createdAt)}</p>
          </div>
          <div className="meta-item">
            <p className="muted small">Atualizado em</p>
            <p>{formatDateTime(entry.updatedAt)}</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Titulo</span>
            <input
              value={entry.title}
              onChange={(event) =>
                setEntry((prev) => (prev ? { ...prev, title: event.target.value } : prev))
              }
            />
          </label>

          <label className="field">
            <span>Categoria</span>
            <input
              value={entry.category}
              onChange={(event) =>
                setEntry((prev) => (prev ? { ...prev, category: event.target.value } : prev))
              }
            />
          </label>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Tags</span>
            <input
              value={entry.tags}
              onChange={(event) =>
                setEntry((prev) => (prev ? { ...prev, tags: event.target.value } : prev))
              }
              placeholder="briefing, qrh, procedimento"
            />
          </label>

          <label className="field">
            <span>Referencia</span>
            <input
              value={entry.reference}
              onChange={(event) =>
                setEntry((prev) => (prev ? { ...prev, reference: event.target.value } : prev))
              }
              placeholder="SOP OPS-12"
            />
          </label>
        </div>

        <label className="field">
          <span>Conteudo</span>
          <textarea
            value={entry.content}
            onChange={(event) =>
              setEntry((prev) => (prev ? { ...prev, content: event.target.value } : prev))
            }
            style={{ minHeight: 240 }}
          />
        </label>

        <div className="form-actions">
          <button type="button" className="button primary" onClick={onSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar alteracoes"}
          </button>
          {canDelete ? (
            <button type="button" className="button danger" onClick={onDelete}>
              Excluir documento
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
