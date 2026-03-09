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
import { incidentSchema } from "@/lib/validations";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "incident:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    const incident = await db.incident.findUnique({ where: { id: idResult.id } });

    if (!incident) {
      return apiError("Ocorrencia nao encontrada.", 404);
    }

    return NextResponse.json({ incident });
  } catch (error) {
    return handleUnexpectedApiError(error, "incidents.id.get");
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "incident:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = incidentSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Dados de ocorrencia invalidos.", 400);
    }

    const incident = await db.incident.update({
      where: { id: idResult.id },
      data: {
        title: parsed.data.title,
        category: parsed.data.category,
        description: parsed.data.description,
        severity: parsed.data.severity,
        status: parsed.data.status,
        occurredAt: new Date(parsed.data.occurredAt),
        observations: parsed.data.observations ?? null,
      },
    });

    return NextResponse.json({ incident });
  } catch (error) {
    if (isPrismaNotFound(error)) {
      return apiError("Ocorrencia nao encontrada.", 404);
    }

    return handleUnexpectedApiError(error, "incidents.id.put");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "incident:delete");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    await db.incident.delete({ where: { id: idResult.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isPrismaNotFound(error)) {
      return apiError("Ocorrencia nao encontrada.", 404);
    }

    return handleUnexpectedApiError(error, "incidents.id.delete");
  }
}
