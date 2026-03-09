import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const defaultManifestPath = path.resolve(projectRoot, "data", "aviation", "manifest.v1.json");

function checksum(content) {
  return createHash("sha256").update(content).digest("hex");
}

function toIsoDate(value) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

async function readJson(absolutePath) {
  const rawWithBom = await readFile(absolutePath, "utf8");
  const raw = rawWithBom.replace(/^\uFEFF/, "");

  return {
    raw,
    parsed: JSON.parse(raw),
  };
}

function tagsToString(tags) {
  if (!tags) {
    return null;
  }

  if (Array.isArray(tags)) {
    return tags.join(",");
  }

  return String(tags);
}

async function upsertSourceCatalog(source, fileRaw) {
  return prisma.dataSourceCatalog.upsert({
    where: {
      sourceKey_version: {
        sourceKey: source.key,
        version: source.version,
      },
    },
    update: {
      name: source.name,
      domain: "AVIATION",
      sourceType: source.type,
      format: source.format,
      provenance: source.provenance,
      notes: source.notes ?? null,
      checksum: checksum(fileRaw),
      importedAt: new Date(),
      isActive: true,
    },
    create: {
      sourceKey: source.key,
      name: source.name,
      domain: "AVIATION",
      sourceType: source.type,
      version: source.version,
      format: source.format,
      provenance: source.provenance,
      notes: source.notes ?? null,
      checksum: checksum(fileRaw),
      importedAt: new Date(),
      isActive: true,
    },
  });
}

async function importEditorialManual(sourceCatalog, payload, sourceVersion) {
  const documents = Array.isArray(payload.documents) ? payload.documents : [];

  await prisma.knowledgeEntry.deleteMany({
    where: { sourceCatalogId: sourceCatalog.id },
  });

  if (documents.length === 0) {
    await prisma.dataSourceCatalog.update({
      where: { id: sourceCatalog.id },
      data: { records: 0 },
    });
    return { knowledgeEntries: 0 };
  }

  await prisma.knowledgeEntry.createMany({
    data: documents.map((doc) => ({
      title: String(doc.title ?? "Untitled editorial document"),
      category: String(doc.category ?? "Manual"),
      tags: tagsToString(doc.tags),
      content: String(doc.content ?? ""),
      reference: doc.reference ? String(doc.reference) : null,
      knowledgeClass: "MANUAL",
      documentVersion: doc.documentVersion ? String(doc.documentVersion) : sourceVersion,
      sourceCatalogId: sourceCatalog.id,
    })),
  });

  await prisma.dataSourceCatalog.update({
    where: { id: sourceCatalog.id },
    data: { records: documents.length },
  });

  return { knowledgeEntries: documents.length };
}

async function importStructuredDataset(sourceCatalog, payload) {
  const datasetKey = String(payload.datasetKey ?? sourceCatalog.sourceKey);
  const records = Array.isArray(payload.records) ? payload.records : [];

  await prisma.structuredDatasetRecord.deleteMany({
    where: { sourceCatalogId: sourceCatalog.id },
  });

  if (records.length === 0) {
    await prisma.dataSourceCatalog.update({
      where: { id: sourceCatalog.id },
      data: { records: 0 },
    });
    return { datasetRecords: 0 };
  }

  await prisma.structuredDatasetRecord.createMany({
    data: records.map((record, index) => ({
      sourceCatalogId: sourceCatalog.id,
      datasetKey,
      recordKey: String(record.recordKey ?? `${datasetKey}-${index + 1}`),
      payload: JSON.stringify(record.payload ?? {}),
      effectiveFrom: toIsoDate(record.effectiveFrom),
      effectiveTo: toIsoDate(record.effectiveTo),
    })),
  });

  await prisma.dataSourceCatalog.update({
    where: { id: sourceCatalog.id },
    data: { records: records.length },
  });

  return { datasetRecords: records.length };
}

async function importOperationalRules(sourceCatalog, payload, sourceVersion) {
  const rules = Array.isArray(payload.rules) ? payload.rules : [];

  await prisma.operationalRule.deleteMany({
    where: { sourceCatalogId: sourceCatalog.id },
  });

  if (rules.length === 0) {
    await prisma.dataSourceCatalog.update({
      where: { id: sourceCatalog.id },
      data: { records: 0 },
    });
    return { operationalRules: 0 };
  }

  await prisma.operationalRule.createMany({
    data: rules.map((rule, index) => ({
      sourceCatalogId: sourceCatalog.id,
      ruleCode: String(rule.ruleCode ?? `RULE-${index + 1}`),
      title: String(rule.title ?? "Operational rule"),
      category: String(rule.category ?? "General"),
      triggerText: String(rule.triggerText ?? ""),
      recommendationText: String(rule.recommendationText ?? ""),
      severityHint: String(rule.severityHint ?? "MEDIUM"),
      evidenceRefs: Array.isArray(rule.evidenceRefs)
        ? rule.evidenceRefs.join(",")
        : rule.evidenceRefs
          ? String(rule.evidenceRefs)
          : null,
      version: String(rule.version ?? sourceVersion),
      status: String(rule.status ?? "ACTIVE"),
    })),
  });

  await prisma.dataSourceCatalog.update({
    where: { id: sourceCatalog.id },
    data: { records: rules.length },
  });

  return { operationalRules: rules.length };
}

async function importOccurrenceCorpus(sourceCatalog, payload) {
  const entries = Array.isArray(payload.entries) ? payload.entries : [];

  await prisma.occurrenceCorpusEntry.deleteMany({
    where: { sourceCatalogId: sourceCatalog.id },
  });

  if (entries.length === 0) {
    await prisma.dataSourceCatalog.update({
      where: { id: sourceCatalog.id },
      data: { records: 0 },
    });
    return { occurrenceCorpusEntries: 0 };
  }

  await prisma.occurrenceCorpusEntry.createMany({
    data: entries.map((entry, index) => ({
      sourceCatalogId: sourceCatalog.id,
      externalRef: String(entry.externalRef ?? `CORPUS-${index + 1}`),
      title: String(entry.title ?? "Occurrence entry"),
      aircraftFamily: entry.aircraftFamily ? String(entry.aircraftFamily) : null,
      phaseOfFlight: String(entry.phaseOfFlight ?? "Unknown"),
      occurrenceClass: String(entry.occurrenceClass ?? "General"),
      severity: String(entry.severity ?? "MEDIUM"),
      narrative: String(entry.narrative ?? ""),
      findings: String(entry.findings ?? ""),
      lessonsLearned: String(entry.lessonsLearned ?? ""),
      region: entry.region ? String(entry.region) : null,
      occurredAt: toIsoDate(entry.occurredAt),
    })),
  });

  await prisma.dataSourceCatalog.update({
    where: { id: sourceCatalog.id },
    data: { records: entries.length },
  });

  return { occurrenceCorpusEntries: entries.length };
}

async function importSource(source, manifestDir) {
  const sourcePath = path.resolve(manifestDir, source.file);
  const file = await readJson(sourcePath);
  const sourceCatalog = await upsertSourceCatalog(source, file.raw);

  if (source.type === "EDITORIAL_MANUAL") {
    return importEditorialManual(sourceCatalog, file.parsed, source.version);
  }

  if (source.type === "STRUCTURED_DATASET") {
    return importStructuredDataset(sourceCatalog, file.parsed);
  }

  if (source.type === "OPERATIONAL_RULESET") {
    return importOperationalRules(sourceCatalog, file.parsed, source.version);
  }

  if (source.type === "INCIDENT_CORPUS") {
    return importOccurrenceCorpus(sourceCatalog, file.parsed);
  }

  throw new Error(`Tipo de fonte nao suportado: ${source.type}`);
}

async function main() {
  const manifestArg = process.argv[2];
  const manifestPath = manifestArg
    ? path.resolve(projectRoot, manifestArg)
    : defaultManifestPath;

  const manifestFile = await readJson(manifestPath);
  const manifest = manifestFile.parsed;

  if (!Array.isArray(manifest.sources) || manifest.sources.length === 0) {
    throw new Error("Manifest sem fontes para ingestao.");
  }

  const run = await prisma.ingestionRun.create({
    data: {
      pipeline: "aviation-local-ingestion",
      manifestVersion: String(manifest.manifestVersion ?? "unknown"),
      status: "RUNNING",
    },
  });

  const summary = {
    manifestVersion: String(manifest.manifestVersion ?? "unknown"),
    sourcesProcessed: 0,
    knowledgeEntries: 0,
    datasetRecords: 0,
    operationalRules: 0,
    occurrenceCorpusEntries: 0,
  };

  const manifestDir = path.dirname(manifestPath);

  try {
    for (const source of manifest.sources) {
      const result = await importSource(source, manifestDir);

      summary.sourcesProcessed += 1;
      summary.knowledgeEntries += result.knowledgeEntries ?? 0;
      summary.datasetRecords += result.datasetRecords ?? 0;
      summary.operationalRules += result.operationalRules ?? 0;
      summary.occurrenceCorpusEntries += result.occurrenceCorpusEntries ?? 0;
    }

    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        status: "SUCCESS",
        finishedAt: new Date(),
        summary: JSON.stringify(summary),
      },
    });

    console.log("[AIPA] Ingestao concluida com sucesso.");
    console.log("[AIPA] Resumo:", summary);
  } catch (error) {
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        status: "FAILED",
        finishedAt: new Date(),
        errorMessage: error instanceof Error ? error.message : "Unknown error",
      },
    });

    throw error;
  }
}

main()
  .catch((error) => {
    console.error("[AIPA] Falha na ingestao:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


