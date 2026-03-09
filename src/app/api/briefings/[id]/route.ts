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
import { briefingSchema } from "@/lib/validations";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "briefing:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    const note = await db.briefingNote.findUnique({
      where: { id: idResult.id },
      include: { author: { select: { name: true, email: true } } },
    });

    if (!note) {
      return apiError("Registro nao encontrado.", 404);
    }

    return NextResponse.json({ note });
  } catch (error) {
    return handleUnexpectedApiError(error, "briefings.id.get");
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "briefing:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = briefingSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Dados de briefing ou nota invalidos.", 400);
    }

    const note = await db.briefingNote.update({
      where: { id: idResult.id },
      data: {
        title: parsed.data.title,
        type: parsed.data.type,
        content: parsed.data.content,
        flightRef: parsed.data.flightRef ?? null,
        eventDate: parsed.data.eventDate ? new Date(parsed.data.eventDate) : null,
      },
      include: {
        author: {
          select: { name: true, email: true },
        },
      },
    });

    return NextResponse.json({ note });
  } catch (error) {
    if (isPrismaNotFound(error)) {
      return apiError("Registro nao encontrado.", 404);
    }

    return handleUnexpectedApiError(error, "briefings.id.put");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "briefing:delete");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    await db.briefingNote.delete({ where: { id: idResult.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isPrismaNotFound(error)) {
      return apiError("Registro nao encontrado.", 404);
    }

    return handleUnexpectedApiError(error, "briefings.id.delete");
  }
}
