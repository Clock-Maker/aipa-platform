import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  apiError,
  handleUnexpectedApiError,
  requireApiPermission,
} from "@/lib/api-helpers";
import { buildMockAssistantResponse } from "@/lib/assistant";
import { db } from "@/lib/db";
import { assistantPromptSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const authResult = await requireApiPermission(request, "assistant:read");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const interactions = await db.assistantInteraction.findMany({
      where: { userId: authResult.session.userId },
      take: 40,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ interactions: interactions.reverse() });
  } catch (error) {
    return handleUnexpectedApiError(error, "assistant.messages.get");
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiPermission(request, "assistant:write");

  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const payload = await request.json().catch(() => null);
    const parsed = assistantPromptSchema.safeParse(payload);

    if (!parsed.success) {
      return apiError("Pergunta invalida.", 400);
    }

    const answer = buildMockAssistantResponse(parsed.data.question);

    const interaction = await db.assistantInteraction.create({
      data: {
        question: parsed.data.question,
        answer,
        context: parsed.data.context ?? null,
        userId: authResult.session.userId,
      },
    });

    return NextResponse.json({ interaction }, { status: 201 });
  } catch (error) {
    return handleUnexpectedApiError(error, "assistant.messages.post");
  }
}
