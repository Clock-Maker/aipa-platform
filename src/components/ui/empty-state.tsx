import Link from "next/link";

export default function EmptyState({
  title,
  description,
  ctaLabel,
  ctaHref,
}: {
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
}) {
  return (
    <div className="empty-state" role="status" aria-live="polite">
      <span className="empty-state-icon" aria-hidden>
        AI
      </span>
      <h3>{title}</h3>
      <p className="muted">{description}</p>
      {ctaLabel && ctaHref ? (
        <Link href={ctaHref} className="button ghost small">
          {ctaLabel}
        </Link>
      ) : null}
    </div>
  );
}
