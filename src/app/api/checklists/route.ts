import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  apiError,
  handleUnexpectedApiError,
  requireApiPermission,
} from "@/lib/api-helpers";
import { db } from "@/lib/db";
import {
  isChecklistCategory,
  normalizeQueryValue,
  type ChecklistCategory,
} from "@/lib/domain";
import { createPaginationPayload, parseListQuery } from "@/lib/query-params";
import { checklistSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const authResult = await requireApiPermission(request, "checklist:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const categoryParam = normalizeQueryValue(request.nextUrl.searchParams.get("category"));
    const queryParam = normalizeQueryValue(request.nextUrl.searchParams.get("q"));

    if (categoryParam && !isChecklistCategory(categoryParam)) {
      return apiError("Categoria invalida.", 400);
    }

    const listQuery = parseListQuery(request.nextUrl.searchParams);

    const where = {
      category: categoryParam as ChecklistCategory | undefined,
      OR: queryParam
        ? [
            { title: { contains: queryParam } },
            { description: { contains: queryParam } },
          ]
        : undefined,
    };

    const [total, checklists] = await db.$transaction([
      db.checklist.count({ where }),
      db.checklist.findMany({
        where,
        include: {
          items: {
            orderBy: { sortOrder: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: listQuery.skip,
        take: listQuery.take,
      }),
    ]);

    return NextResponse.json({
      checklists,
      pagination: createPaginationPayload(listQuery, total),
    });
  } catch (error) {
    return handleUnexpectedApiError(error, "checklists.get");
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiPermission(request, "checklist:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = checklistSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Dados de checklist invalidos.", 400);
    }

    const created = await db.$transaction(async (tx) => {
      const checklist = await tx.checklist.create({
        data: {
          title: parsed.data.title,
          category: parsed.data.category,
          description: parsed.data.description ?? null,
        },
      });

      await tx.checklistItem.createMany({
        data: parsed.data.items.map((item, index) => ({
          checklistId: checklist.id,
          label: item.label,
          sortOrder: index + 1,
          isCompleted: item.isCompleted,
          note: item.note ?? null,
        })),
      });

      return tx.checklist.findUniqueOrThrow({
        where: { id: checklist.id },
        include: { items: { orderBy: { sortOrder: "asc" } } },
      });
    });

    return NextResponse.json({ checklist: created }, { status: 201 });
  } catch (error) {
    return handleUnexpectedApiError(error, "checklists.post");
  }
}
