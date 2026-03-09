import { db } from "@/lib/db";
import {
  buildSnippet,
  expandTokens,
  normalizeText,
  scoreTermMatches,
  tokenize,
} from "@/lib/intelligence/text";
import { searchKnowledgeIntelligence } from "@/lib/intelligence/knowledge-search";
import type {
  IntelligenceReference,
  RetrievalContextResult,
  SafetySignal,
} from "@/lib/intelligence/types";

type IncidentCandidate = {
  id: string;
  title: string;
  category: string;
  description: string;
  severity: string;
  status: string;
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

type RuleCandidate = {
  ruleCode: string;
  title: string;
  category: string;
  triggerText: string;
  recommendationText: string;
  severityHint: string;
  evidenceRefs: string | null;
};

type CorpusCandidate = {
  title: string;
  phaseOfFlight: string;
  occurrenceClass: string;
  severity: string;
  narrative: string;
  findings: string;
  lessonsLearned: string;
};

type DatasetCandidate = {
  datasetKey: string;
  recordKey: string;
  payload: string;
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

function scoreOperationalRule(rule: RuleCandidate, terms: string[]): number {
  const title = normalizeText(rule.title);
  const category = normalizeText(rule.category);
  const triggerText = normalizeText(rule.triggerText);
  const recommendation = normalizeText(rule.recommendationText);
  const evidence = normalizeText(rule.evidenceRefs ?? "");

  let score = 0;
  score += scoreTermMatches(title, terms, 7);
  score += scoreTermMatches(category, terms, 3);
  score += scoreTermMatches(triggerText, terms, 4);
  score += scoreTermMatches(recommendation, terms, 3);
  score += scoreTermMatches(evidence, terms, 2);

  if (rule.severityHint === "CRITICAL") {
    score += 2;
  }

  return score;
}

function scoreCorpusEntry(entry: CorpusCandidate, terms: string[]): number {
  const title = normalizeText(entry.title);
  const phase = normalizeText(entry.phaseOfFlight);
  const kind = normalizeText(entry.occurrenceClass);
  const narrative = normalizeText(entry.narrative);
  const findings = normalizeText(entry.findings);
  const lessons = normalizeText(entry.lessonsLearned);

  let score = 0;
  score += scoreTermMatches(title, terms, 6);
  score += scoreTermMatches(phase, terms, 2);
  score += scoreTermMatches(kind, terms, 3);
  score += scoreTermMatches(narrative, terms, 2);
  score += scoreTermMatches(findings, terms, 2);
  score += scoreTermMatches(lessons, terms, 2);

  if (entry.severity === "CRITICAL") {
    score += 2;
  }

  return score;
}

function scoreDatasetRecord(record: DatasetCandidate, terms: string[]): number {
  const datasetKey = normalizeText(record.datasetKey);
  const recordKey = normalizeText(record.recordKey);
  const payload = normalizeText(record.payload);

  let score = 0;
  score += scoreTermMatches(datasetKey, terms, 3);
  score += scoreTermMatches(recordKey, terms, 2);
  score += scoreTermMatches(payload, terms, 2);

  return score;
}

function toIncidentReference(
  incident: IncidentCandidate,
  score: number,
  terms: string[],
): IntelligenceReference {
  return {
    kind: "INCIDENT",
    id: incident.id,
    title: incident.title,
    href: `/incidents/${incident.id}`,
    snippet: buildSnippet(incident.description, terms),
    score,
  };
}

function toChecklistReference(
  checklist: ChecklistCandidate,
  score: number,
  terms: string[],
): IntelligenceReference {
  const snippetSource =
    checklist.description ?? checklist.items.map((item) => item.label).join(" ");

  return {
    kind: "CHECKLIST",
    id: checklist.id,
    title: checklist.title,
    href: `/checklists/${checklist.id}`,
    snippet: buildSnippet(snippetSource, terms),
    score,
  };
}

function toSafetySignal(rule: RuleCandidate, score: number): SafetySignal {
  return {
    ruleCode: rule.ruleCode,
    title: rule.title,
    severityHint: rule.severityHint,
    recommendation: rule.recommendationText,
    matchScore: score,
  };
}

function buildDatasetInsight(record: DatasetCandidate, terms: string[]): string {
  return `${record.datasetKey}/${record.recordKey}: ${buildSnippet(record.payload, terms, 120)}`;
}

function buildCorpusInsight(entry: CorpusCandidate, terms: string[]): string {
  return `${entry.title} (${entry.phaseOfFlight}, ${entry.occurrenceClass}): ${buildSnippet(
    entry.lessonsLearned,
    terms,
    120,
  )}`;
}

export async function retrieveOperationalContext(
  question: string,
  context: string | null,
): Promise<RetrievalContextResult> {
  const query = `${question} ${context ?? ""}`.trim();
  const baseTerms = tokenize(query);

  if (baseTerms.length === 0) {
    return {
      query,
      terms: [],
      mode: "FALLBACK",
      references: [],
      safetySignals: [],
      datasetInsights: [],
      corpusInsights: [],
    };
  }

  const expandedTerms = expandTokens(baseTerms);

  const [knowledgeHits, incidents, checklists, rules, corpusEntries, datasetRecords] =
    await Promise.all([
      searchKnowledgeIntelligence(query, 4),
      db.incident.findMany({
        take: 40,
        orderBy: { occurredAt: "desc" },
        where: { status: { in: ["OPEN", "INVESTIGATING", "RESOLVED"] } },
      }),
      db.checklist.findMany({
        take: 40,
        orderBy: { updatedAt: "desc" },
        include: {
          items: {
            select: { label: true },
            orderBy: { sortOrder: "asc" },
            take: 8,
          },
        },
      }),
      db.operationalRule.findMany({
        where: { status: "ACTIVE" },
        take: 80,
        orderBy: { updatedAt: "desc" },
      }),
      db.occurrenceCorpusEntry.findMany({
        take: 80,
        orderBy: { occurredAt: "desc" },
      }),
      db.structuredDatasetRecord.findMany({
        take: 120,
        orderBy: { updatedAt: "desc" },
      }),
    ]);

  const incidentReferences = incidents
    .map((incident) => ({ incident, score: scoreIncident(incident, expandedTerms) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((item) => toIncidentReference(item.incident, item.score, expandedTerms));

  const checklistReferences = checklists
    .map((checklist) => ({
      checklist,
      score: scoreChecklist(checklist, expandedTerms),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((item) => toChecklistReference(item.checklist, item.score, expandedTerms));

  const knowledgeReferences: IntelligenceReference[] = knowledgeHits.map((hit) => ({
    kind: "KNOWLEDGE",
    id: hit.id,
    title: hit.title,
    href: hit.href,
    snippet: hit.snippet,
    score: hit.score,
  }));

  const safetySignals = rules
    .map((rule) => ({ rule, score: scoreOperationalRule(rule, expandedTerms) }))
    .filter((item) => item.score >= 6)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => toSafetySignal(item.rule, item.score));

  const corpusInsights = corpusEntries
    .map((entry) => ({ entry, score: scoreCorpusEntry(entry, expandedTerms) }))
    .filter((item) => item.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((item) => buildCorpusInsight(item.entry, expandedTerms));

  const datasetInsights = datasetRecords
    .map((record) => ({ record, score: scoreDatasetRecord(record, expandedTerms) }))
    .filter((item) => item.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((item) => buildDatasetInsight(item.record, expandedTerms));

  const references = [...knowledgeReferences, ...incidentReferences, ...checklistReferences]
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const mode =
    references.length > 0 ||
    safetySignals.length > 0 ||
    datasetInsights.length > 0 ||
    corpusInsights.length > 0
      ? "RETRIEVAL"
      : "FALLBACK";

  return {
    query,
    terms: expandedTerms,
    mode,
    references,
    safetySignals,
    datasetInsights,
    corpusInsights,
  };
}