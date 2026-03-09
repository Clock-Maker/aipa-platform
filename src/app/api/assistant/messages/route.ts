import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  apiError,
  handleUnexpectedApiError,
  requireApiPermission,
} from "@/lib/api-helpers";
import { db } from "@/lib/db";
import { generateOperationalAssistantResponse } from "@/lib/intelligence/assistant-response";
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

    const intelligence = await generateOperationalAssistantResponse(
      parsed.data.question,
      parsed.data.context ?? null,
    );

    const interaction = await db.assistantInteraction.create({
      data: {
        question: parsed.data.question,
        answer: intelligence.answer,
        context: parsed.data.context ?? null,
        userId: authResult.session.userId,
      },
    });

    return NextResponse.json(
      {
        interaction: {
          ...interaction,
          references: intelligence.references,
          intelligence: {
            mode: intelligence.mode,
            confidence: intelligence.confidence,
            safetySignals: intelligence.safetySignals,
            datasetInsights: intelligence.datasetInsights,
            corpusInsights: intelligence.corpusInsights,
          },
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleUnexpectedApiError(error, "assistant.messages.post");
  }
}
