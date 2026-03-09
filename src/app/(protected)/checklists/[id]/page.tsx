import ChecklistDetail from "@/components/modules/checklist-detail";

export default function ChecklistDetailPage({ params }: { params: { id: string } }) {
  return <ChecklistDetail id={params.id} />;
}
