import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  apiError,
  handleUnexpectedApiError,
  requireApiPermission,
} from "@/lib/api-helpers";
import { db } from "@/lib/db";
import { normalizeQueryValue } from "@/lib/domain";
import { createPaginationPayload, parseListQuery } from "@/lib/query-params";
import { knowledgeSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const authResult = await requireApiPermission(request, "knowledge:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const category = normalizeQueryValue(request.nextUrl.searchParams.get("category"));
    const query = normalizeQueryValue(request.nextUrl.searchParams.get("q"));
    const listQuery = parseListQuery(request.nextUrl.searchParams);

    const where = {
      category,
      OR: query
        ? [
            { title: { contains: query } },
            { tags: { contains: query } },
            { content: { contains: query } },
            { reference: { contains: query } },
          ]
        : undefined,
    };

    const [total, entries] = await db.$transaction([
      db.knowledgeEntry.count({ where }),
      db.knowledgeEntry.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: listQuery.skip,
        take: listQuery.take,
      }),
    ]);

    return NextResponse.json({
      entries,
      pagination: createPaginationPayload(listQuery, total),
    });
  } catch (error) {
    return handleUnexpectedApiError(error, "knowledge.get");
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiPermission(request, "knowledge:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = knowledgeSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Dados da base de conhecimento invalidos.", 400);
    }

    const entry = await db.knowledgeEntry.create({
      data: {
        title: parsed.data.title,
        category: parsed.data.category,
        tags: parsed.data.tags ?? null,
        content: parsed.data.content,
        reference: parsed.data.reference ?? null,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    return handleUnexpectedApiError(error, "knowledge.post");
  }
}
