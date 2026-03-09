import clsx from "clsx";

type Tone = "neutral" | "success" | "warning" | "danger";

export default function Badge({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  return <span className={clsx("badge", `badge-${tone}`)}>{label}</span>;
}
