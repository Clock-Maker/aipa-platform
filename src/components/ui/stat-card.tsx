export default function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <article className="stat-card">
      <p className="muted small">{label}</p>
      <p className="stat-value">{value}</p>
      {hint ? <p className="muted small">{hint}</p> : null}
    </article>
  );
}
