import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  apiError,
  handleUnexpectedApiError,
  requireApiPermission,
} from "@/lib/api-helpers";
import { db } from "@/lib/db";
import { isNoteType, normalizeQueryValue, type NoteType } from "@/lib/domain";
import { createPaginationPayload, parseListQuery } from "@/lib/query-params";
import { briefingSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const authResult = await requireApiPermission(request, "briefing:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const typeParam = normalizeQueryValue(request.nextUrl.searchParams.get("type"));
    const queryParam = normalizeQueryValue(request.nextUrl.searchParams.get("q"));

    if (typeParam && !isNoteType(typeParam)) {
      return apiError("Tipo invalido.", 400);
    }

    const listQuery = parseListQuery(request.nextUrl.searchParams);

    const where = {
      type: typeParam as NoteType | undefined,
      OR: queryParam
        ? [
            { title: { contains: queryParam } },
            { content: { contains: queryParam } },
            { flightRef: { contains: queryParam } },
          ]
        : undefined,
    };

    const [total, notes] = await db.$transaction([
      db.briefingNote.count({ where }),
      db.briefingNote.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: listQuery.skip,
        take: listQuery.take,
        include: {
          author: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      notes,
      pagination: createPaginationPayload(listQuery, total),
    });
  } catch (error) {
    return handleUnexpectedApiError(error, "briefings.get");
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiPermission(request, "briefing:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = briefingSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Dados de briefing ou nota invalidos.", 400);
    }

    const note = await db.briefingNote.create({
      data: {
        title: parsed.data.title,
        type: parsed.data.type,
        content: parsed.data.content,
        flightRef: parsed.data.flightRef ?? null,
        eventDate: parsed.data.eventDate ? new Date(parsed.data.eventDate) : null,
        authorId: authResult.session.userId,
      },
      include: {
        author: {
          select: { name: true, email: true },
        },
      },
    });

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    return handleUnexpectedApiError(error, "briefings.post");
  }
}
