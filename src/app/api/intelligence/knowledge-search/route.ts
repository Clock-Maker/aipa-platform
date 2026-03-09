import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  apiError,
  handleUnexpectedApiError,
  requireApiPermission,
} from "@/lib/api-helpers";
import { searchKnowledgeIntelligence } from "@/lib/intelligence/knowledge-search";
import { intelligenceSearchQuerySchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const authResult = await requireApiPermission(request, "knowledge:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  const parsed = intelligenceSearchQuerySchema.safeParse({
    q: request.nextUrl.searchParams.get("q"),
    limit: request.nextUrl.searchParams.get("limit") ?? 6,
  });

  if (!parsed.success) {
    return apiError("Parametros de busca inteligente invalidos.", 400);
  }

  try {
    const hits = await searchKnowledgeIntelligence(parsed.data.q, parsed.data.limit);

    return NextResponse.json({
      query: parsed.data.q,
      hits,
    });
  } catch (error) {
    return handleUnexpectedApiError(error, "intelligence.knowledge-search");
  }
}
