import { db } from "@/lib/db";
import { buildSnippet, expandTokens, matchedTerms, normalizeText, scoreTermMatches, tokenize } from "@/lib/intelligence/text";
import type { KnowledgeIntelligenceHit } from "@/lib/intelligence/types";

type KnowledgeCandidate = {
  id: string;
  title: string;
  category: string;
  tags: string | null;
  reference: string | null;
  content: string;
  updatedAt: Date;
};

function knowledgeRecencyBoost(updatedAt: Date): number {
  const ageHours = (Date.now() - updatedAt.getTime()) / (1000 * 60 * 60);

  if (ageHours <= 24) {
    return 2;
  }

  if (ageHours <= 24 * 7) {
    return 1;
  }

  return 0;
}

function scoreKnowledgeEntry(
  entry: KnowledgeCandidate,
  baseTerms: string[],
  expandedTerms: string[],
  normalizedQuery: string,
): { score: number; matched: string[]; snippet: string } {
  const title = normalizeText(entry.title);
  const category = normalizeText(entry.category);
  const tags = normalizeText(entry.tags ?? "");
  const reference = normalizeText(entry.reference ?? "");
  const content = normalizeText(entry.content);

  let score = 0;
  score += scoreTermMatches(title, baseTerms, 7);
  score += scoreTermMatches(category, baseTerms, 4);
  score += scoreTermMatches(tags, baseTerms, 4);
  score += scoreTermMatches(reference, baseTerms, 3);
  score += scoreTermMatches(content, baseTerms, 2);

  score += scoreTermMatches(title, expandedTerms, 2);
  score += scoreTermMatches(content, expandedTerms, 1);

  if (normalizedQuery.length >= 6 && content.includes(normalizedQuery)) {
    score += 8;
  }

  score += knowledgeRecencyBoost(entry.updatedAt);

  const matched = matchedTerms(`${title} ${category} ${tags} ${reference} ${content}`, expandedTerms);
  const snippet = buildSnippet(entry.content, matched.length > 0 ? matched : expandedTerms);

  return { score, matched, snippet };
}

export async function searchKnowledgeIntelligence(
  query: string,
  limit = 6,
): Promise<KnowledgeIntelligenceHit[]> {
  const baseTerms = tokenize(query);

  if (baseTerms.length === 0) {
    return [];
  }

  const expandedTerms = expandTokens(baseTerms);
  const normalizedQuery = normalizeText(query);

  const entries = await db.knowledgeEntry.findMany({
    take: 250,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      tags: true,
      reference: true,
      content: true,
      updatedAt: true,
    },
  });

  const ranked = entries
    .map((entry) => {
      const scored = scoreKnowledgeEntry(entry, baseTerms, expandedTerms, normalizedQuery);
      return {
        entry,
        score: scored.score,
        matched: scored.matched,
        snippet: scored.snippet,
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return ranked.map((item) => ({
    id: item.entry.id,
    title: item.entry.title,
    category: item.entry.category,
    tags: item.entry.tags,
    reference: item.entry.reference,
    updatedAt: item.entry.updatedAt.toISOString(),
    snippet: item.snippet,
    score: item.score,
    matchedTerms: item.matched,
    href: `/knowledge/${item.entry.id}`,
  }));
}
