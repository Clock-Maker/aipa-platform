import type { PaginationPayload } from "@/lib/contracts";

export type ListQuery = {
  page: number;
  limit: number;
  skip: number;
  take: number;
};

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }

  return parsed;
}

export function parseListQuery(searchParams: URLSearchParams): ListQuery {
  const page = parsePositiveInt(searchParams.get("page"), 1);
  const rawLimit = parsePositiveInt(searchParams.get("limit"), DEFAULT_LIMIT);
  const limit = Math.min(rawLimit, MAX_LIMIT);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}

export function createPaginationPayload(query: ListQuery, total: number): PaginationPayload {
  return {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
}
