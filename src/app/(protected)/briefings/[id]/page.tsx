import BriefingDetail from "@/components/modules/briefing-detail";

export default function BriefingDetailPage({ params }: { params: { id: string } }) {
  return <BriefingDetail id={params.id} />;
}
