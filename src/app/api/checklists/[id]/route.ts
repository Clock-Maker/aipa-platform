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
import { checklistSchema } from "@/lib/validations";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "checklist:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    const checklist = await db.checklist.findUnique({
      where: { id: idResult.id },
      include: { items: { orderBy: { sortOrder: "asc" } } },
    });

    if (!checklist) {
      return apiError("Checklist nao encontrado.", 404);
    }

    return NextResponse.json({ checklist });
  } catch (error) {
    return handleUnexpectedApiError(error, "checklists.id.get");
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "checklist:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = checklistSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Dados de checklist invalidos.", 400);
    }

    const existing = await db.checklist.findUnique({
      where: { id: idResult.id },
      include: { items: true },
    });

    if (!existing) {
      return apiError("Checklist nao encontrado.", 404);
    }

    const updated = await db.$transaction(async (tx) => {
      await tx.checklist.update({
        where: { id: idResult.id },
        data: {
          title: parsed.data.title,
          category: parsed.data.category,
          description: parsed.data.description ?? null,
        },
      });

      const existingIds = new Set(existing.items.map((item) => item.id));
      const incomingIds = parsed.data.items
        .map((item) => item.id)
        .filter((itemId): itemId is string => Boolean(itemId));

      await tx.checklistItem.deleteMany({
        where: {
          checklistId: idResult.id,
          id: { notIn: incomingIds },
        },
      });

      for (const [index, item] of parsed.data.items.entries()) {
        if (item.id && existingIds.has(item.id)) {
          await tx.checklistItem.update({
            where: { id: item.id },
            data: {
              label: item.label,
              sortOrder: index + 1,
              isCompleted: item.isCompleted,
              note: item.note ?? null,
            },
          });
          continue;
        }

        await tx.checklistItem.create({
          data: {
            checklistId: idResult.id,
            label: item.label,
            sortOrder: index + 1,
            isCompleted: item.isCompleted,
            note: item.note ?? null,
          },
        });
      }

      return tx.checklist.findUniqueOrThrow({
        where: { id: idResult.id },
        include: { items: { orderBy: { sortOrder: "asc" } } },
      });
    });

    return NextResponse.json({ checklist: updated });
  } catch (error) {
    return handleUnexpectedApiError(error, "checklists.id.put");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authResult = await requireApiPermission(request, "checklist:delete");

  if ("response" in authResult) {
    return authResult.response;
  }

  const idResult = requireEntityId(params.id);

  if ("response" in idResult) {
    return idResult.response;
  }

  try {
    await db.checklist.delete({ where: { id: idResult.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isPrismaNotFound(error)) {
      return apiError("Checklist nao encontrado.", 404);
    }

    return handleUnexpectedApiError(error, "checklists.id.delete");
  }
}
