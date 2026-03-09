import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  apiError,
  handleUnexpectedApiError,
  requireApiPermission,
} from "@/lib/api-helpers";
import { db } from "@/lib/db";
import {
  isIncidentSeverity,
  isIncidentStatus,
  normalizeQueryValue,
  type IncidentSeverity,
  type IncidentStatus,
} from "@/lib/domain";
import { createPaginationPayload, parseListQuery } from "@/lib/query-params";
import { incidentSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const authResult = await requireApiPermission(request, "incident:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const statusParam = normalizeQueryValue(request.nextUrl.searchParams.get("status"));
    const severityParam = normalizeQueryValue(request.nextUrl.searchParams.get("severity"));
    const queryParam = normalizeQueryValue(request.nextUrl.searchParams.get("q"));

    if (statusParam && !isIncidentStatus(statusParam)) {
      return apiError("Status invalido.", 400);
    }

    if (severityParam && !isIncidentSeverity(severityParam)) {
      return apiError("Severidade invalida.", 400);
    }

    const listQuery = parseListQuery(request.nextUrl.searchParams);

    const where = {
      status: statusParam as IncidentStatus | undefined,
      severity: severityParam as IncidentSeverity | undefined,
      OR: queryParam
        ? [
            { title: { contains: queryParam } },
            { category: { contains: queryParam } },
            { description: { contains: queryParam } },
          ]
        : undefined,
    };

    const [total, incidents] = await db.$transaction([
      db.incident.count({ where }),
      db.incident.findMany({
        where,
        orderBy: { occurredAt: "desc" },
        skip: listQuery.skip,
        take: listQuery.take,
      }),
    ]);

    return NextResponse.json({
      incidents,
      pagination: createPaginationPayload(listQuery, total),
    });
  } catch (error) {
    return handleUnexpectedApiError(error, "incidents.get");
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiPermission(request, "incident:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = incidentSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Dados de ocorrencia invalidos.", 400);
    }

    const incident = await db.incident.create({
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

    return NextResponse.json({ incident }, { status: 201 });
  } catch (error) {
    return handleUnexpectedApiError(error, "incidents.post");
  }
}
