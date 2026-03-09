import type { PaginationPayload } from "@/lib/contracts";

export default function PaginationControls({
  pagination,
  countOnPage,
  onPageChange,
  loading,
}: {
  pagination: PaginationPayload | null;
  countOnPage: number;
  onPageChange: (nextPage: number) => void;
  loading: boolean;
}) {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }

  return (
    <div className="pagination-bar">
      <p className="muted small">
        Mostrando {countOnPage} de {pagination.total} registros
      </p>
      <div className="pagination-controls">
        <button
          type="button"
          className="button ghost small"
          disabled={loading || pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          Anterior
        </button>
        <span className="muted small">
          Pagina {pagination.page} de {pagination.totalPages}
        </span>
        <button
          type="button"
          className="button ghost small"
          disabled={loading || pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Proxima
        </button>
      </div>
    </div>
  );
}
