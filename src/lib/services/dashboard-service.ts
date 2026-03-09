import { db } from "@/lib/db";
import type { DashboardSummary } from "@/lib/contracts";

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [
    checklistTotal,
    checklistItemsTotal,
    checklistItemsDone,
    incidentTotal,
    incidentOpen,
    incidentInvestigating,
    incidentCriticalOpen,
    knowledgeTotal,
    briefingTotal,
    assistantTotal,
    recentIncidents,
    recentBriefings,
  ] = await Promise.all([
    db.checklist.count(),
    db.checklistItem.count(),
    db.checklistItem.count({ where: { isCompleted: true } }),
    db.incident.count(),
    db.incident.count({ where: { status: "OPEN" } }),
    db.incident.count({ where: { status: "INVESTIGATING" } }),
    db.incident.count({
      where: {
        severity: "CRITICAL",
        status: { in: ["OPEN", "INVESTIGATING"] },
      },
    }),
    db.knowledgeEntry.count(),
    db.briefingNote.count(),
    db.assistantInteraction.count(),
    db.incident.findMany({
      take: 5,
      orderBy: { occurredAt: "desc" },
      select: {
        id: true,
        title: true,
        status: true,
        severity: true,
        occurredAt: true,
      },
    }),
    db.briefingNote.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        type: true,
        createdAt: true,
      },
    }),
  ]);

  const completionRate =
    checklistItemsTotal > 0 ? Math.round((checklistItemsDone / checklistItemsTotal) * 100) : 0;

  const readinessScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        completionRate * 0.5 +
          (incidentCriticalOpen === 0 ? 25 : 0) +
          (incidentOpen + incidentInvestigating <= 2 ? 25 : 10),
      ),
    ),
  );

  return {
    stats: {
      checklistTotal,
      incidentTotal,
      incidentOpen,
      incidentInvestigating,
      incidentCriticalOpen,
      knowledgeTotal,
      briefingTotal,
      assistantTotal,
      completionRate,
      readinessScore,
    },
    recent: {
      incidents: recentIncidents.map((item) => ({
        ...item,
        occurredAt: item.occurredAt.toISOString(),
      })),
      briefings: recentBriefings.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
    },
  };
}
