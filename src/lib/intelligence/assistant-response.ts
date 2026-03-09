import { db } from "@/lib/db";
import { buildMockAssistantResponse } from "@/lib/assistant";
import { buildSnippet, expandTokens, normalizeText, scoreTermMatches, tokenize } from "@/lib/intelligence/text";
import { searchKnowledgeIntelligence } from "@/lib/intelligence/knowledge-search";
import type { AssistantIntelligenceResult, IntelligenceReference } from "@/lib/intelligence/types";

type IncidentCandidate = {
  id: string;
  title: string;
  category: string;
  description: string;
  severity: string;
  status: string;
  occurredAt: Date;
};

type ChecklistCandidate = {
  id: string;
  title: string;
  category: string;
  description: string | null;
  items: Array<{
    label: string;
  }>;
};

function scoreIncident(incident: IncidentCandidate, terms: string[]): number {
  const title = normalizeText(incident.title);
  const category = normalizeText(incident.category);
  const description = normalizeText(incident.description);

  let score = 0;
  score += scoreTermMatches(title, terms, 6);
  score += scoreTermMatches(category, terms, 3);
  score += scoreTermMatches(description, terms, 2);

  if (incident.status === "OPEN" || incident.status === "INVESTIGATING") {
    score += 2;
  }

  if (incident.severity === "CRITICAL") {
    score += 3;
  }

  return score;
}

function scoreChecklist(checklist: ChecklistCandidate, terms: string[]): number {
  const title = normalizeText(checklist.title);
  const category = normalizeText(checklist.category);
  const description = normalizeText(checklist.description ?? "");
  const items = normalizeText(checklist.items.map((item) => item.label).join(" "));

  let score = 0;
  score += scoreTermMatches(title, terms, 5);
  score += scoreTermMatches(category, terms, 3);
  score += scoreTermMatches(description, terms, 2);
  score += scoreTermMatches(items, terms, 1);

  return score;
}

function toIncidentReference(incident: IncidentCandidate, score: number): IntelligenceReference {
  return {
    kind: "INCIDENT",
    id: incident.id,
    title: incident.title,
    href: `/incidents/${incident.id}`,
    snippet: buildSnippet(incident.description, tokenize(incident.title)),
    score,
  };
}

function toChecklistReference(checklist: ChecklistCandidate, score: number): IntelligenceReference {
  const snippetSource = checklist.description || checklist.items.map((item) => item.label).join(" ");

  return {
    kind: "CHECKLIST",
    id: checklist.id,
    title: checklist.title,
    href: `/checklists/${checklist.id}`,
    snippet: buildSnippet(snippetSource, tokenize(checklist.title)),
    score,
  };
}

function computeConfidence(references: IntelligenceReference[]): "LOW" | "MEDIUM" | "HIGH" {
  if (references.length >= 4 && references[0]?.score >= 16) {
    return "HIGH";
  }

  if (references.length >= 2 && references[0]?.score >= 8) {
    return "MEDIUM";
  }

  return "LOW";
}

function composeAnswer(question: string, references: IntelligenceReference[]): string {
  const knowledgeRefs = references.filter((item) => item.kind === "KNOWLEDGE");
  const incidentRefs = references.filter((item) => item.kind === "INCIDENT");
  const checklistRefs = references.filter((item) => item.kind === "CHECKLIST");

  const lines: string[] = [];

  lines.push(
    "Analise assistiva baseada em dados internos do AIPA. Esta resposta e de decision support e nao substitui SOP, QRH ou julgamento tecnico da tripulacao.",
  );

  if (knowledgeRefs.length > 0) {
    lines.push(
      `Base tecnica relacionada: ${knowledgeRefs
        .slice(0, 3)
        .map((item) => item.title)
        .join("; ")}.`,
    );
  }

  if (incidentRefs.length > 0) {
    lines.push(
      `Ocorrencias relevantes para contexto atual: ${incidentRefs
        .slice(0, 2)
        .map((item) => item.title)
        .join("; ")}.`,
    );
  }

  if (checklistRefs.length > 0) {
    lines.push(
      `Checklists sugeridos para consulta rapida: ${checklistRefs
        .slice(0, 2)
        .map((item) => item.title)
        .join("; ")}.`,
    );
  }

  lines.push(
    `Pergunta analisada: \"${question.trim()}\". Recomenda-se confirmar os pontos acima com os procedimentos oficiais aplicaveis antes de decidir ou executar a acao operacional.`,
  );

  return lines.join("\n\n");
}

export async function generateOperationalAssistantResponse(
  question: string,
  context: string | null,
): Promise<AssistantIntelligenceResult> {
  const query = `${question} ${context ?? ""}`.trim();
  const baseTerms = tokenize(query);

  if (baseTerms.length === 0) {
    return {
      answer: buildMockAssistantResponse(question),
      references: [],
      confidence: "LOW",
      mode: "FALLBACK",
    };
  }

  const expandedTerms = expandTokens(baseTerms);

  const [knowledgeHits, incidents, checklists] = await Promise.all([
    searchKnowledgeIntelligence(query, 4),
    db.incident.findMany({
      take: 40,
      orderBy: { occurredAt: "desc" },
      where: {
        status: { in: ["OPEN", "INVESTIGATING", "RESOLVED"] },
      },
    }),
    db.checklist.findMany({
      take: 40,
      orderBy: { updatedAt: "desc" },
      include: {
        items: {
          select: {
            label: true,
          },
          orderBy: { sortOrder: "asc" },
          take: 8,
        },
      },
    }),
  ]);

  const incidentReferences = incidents
    .map((incident) => ({
      incident,
      score: scoreIncident(incident, expandedTerms),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((item) => toIncidentReference(item.incident, item.score));

  const checklistReferences = checklists
    .map((checklist) => ({
      checklist,
      score: scoreChecklist(checklist, expandedTerms),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((item) => toChecklistReference(item.checklist, item.score));

  const knowledgeReferences: IntelligenceReference[] = knowledgeHits.map((hit) => ({
    kind: "KNOWLEDGE",
    id: hit.id,
    title: hit.title,
    href: hit.href,
    snippet: hit.snippet,
    score: hit.score,
  }));

  const references = [...knowledgeReferences, ...incidentReferences, ...checklistReferences]
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  if (references.length === 0) {
    return {
      answer: buildMockAssistantResponse(question),
      references: [],
      confidence: "LOW",
      mode: "FALLBACK",
    };
  }

  return {
    answer: composeAnswer(question, references),
    references,
    confidence: computeConfidence(references),
    mode: "RETRIEVAL",
  };
}
