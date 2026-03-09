import IncidentDetail from "@/components/modules/incident-detail";

export default function IncidentDetailPage({ params }: { params: { id: string } }) {
  return <IncidentDetail id={params.id} />;
}
