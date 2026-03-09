import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  apiError,
  handleUnexpectedApiError,
  isPrismaNotFound,
  requireApiPermission,
  requireEntityId,
} from "@/lib/api-helpers";
import { db } from "@/lib/db";
import { knowledgeSchema } from "@/lib/validations";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "knowledge:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    const entry = await db.knowledgeEntry.findUnique({ where: { id: idResult.id } });

    if (!entry) {
      return apiError("Documento nao encontrado.", 404);
    }

    return NextResponse.json({ entry });
  } catch (error) {
    return handleUnexpectedApiError(error, "knowledge.id.get");
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "knowledge:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = knowledgeSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Dados da base de conhecimento invalidos.", 400);
    }

    const entry = await db.knowledgeEntry.update({
      where: { id: idResult.id },
      data: {
        title: parsed.data.title,
        category: parsed.data.category,
        tags: parsed.data.tags ?? null,
        content: parsed.data.content,
        reference: parsed.data.reference ?? null,
      },
    });

    return NextResponse.json({ entry });
  } catch (error) {
    if (isPrismaNotFound(error)) {
      return apiError("Documento nao encontrado.", 404);
    }

    return handleUnexpectedApiError(error, "knowledge.id.put");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "knowledge:delete");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    await db.knowledgeEntry.delete({ where: { id: idResult.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isPrismaNotFound(error)) {
      return apiError("Documento nao encontrado.", 404);
    }

    return handleUnexpectedApiError(error, "knowledge.id.delete");
  }
}
