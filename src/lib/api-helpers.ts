import { Prisma } from "@prisma/client";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSessionFromRequest, type SessionUser } from "@/lib/auth";
import { hasPermission, type AppPermission } from "@/lib/authorization";
import { entityIdSchema } from "@/lib/validations";

export function apiError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      error: message,
      ...(details !== undefined ? { details } : {}),
    },
    { status },
  );
}

export async function requireApiSession(
  request: NextRequest,
): Promise<{ session: SessionUser } | { response: NextResponse }> {
  const session = await getSessionFromRequest(request);

  if (!session) {
    return { response: apiError("Nao autenticado.", 401) };
  }

  return { session };
}

export async function requireApiPermission(
  request: NextRequest,
  permission: AppPermission,
): Promise<{ session: SessionUser } | { response: NextResponse }> {
  const sessionResult = await requireApiSession(request);

  if ("response" in sessionResult) {
    return sessionResult;
  }

  if (!hasPermission(sessionResult.session.role, permission)) {
    return { response: apiError("Permissao insuficiente para esta operacao.", 403) };
  }

  return sessionResult;
}

export function requireEntityId(
  id: string,
): { id: string } | { response: NextResponse } {
  const parsed = entityIdSchema.safeParse(id);

  if (!parsed.success) {
    return { response: apiError("Identificador invalido.", 400) };
  }

  return { id: parsed.data };
}

export function isPrismaNotFound(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

export function handleUnexpectedApiError(error: unknown, context?: string) {
  if (error instanceof Error) {
    console.error(`[AIPA API] ${context ?? "unexpected"}:`, error.message);
  } else {
    console.error(`[AIPA API] ${context ?? "unexpected"}:`, error);
  }

  return apiError("Erro interno do servidor.", 500);
}
