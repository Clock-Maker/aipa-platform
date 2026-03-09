import KnowledgeDetail from "@/components/modules/knowledge-detail";

export default function KnowledgeDetailPage({ params }: { params: { id: string } }) {
  return <KnowledgeDetail id={params.id} />;
}
