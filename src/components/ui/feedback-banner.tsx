export default function FeedbackBanner({
  tone,
  message,
}: {
  tone: "error" | "success";
  message: string | null;
}) {
  if (!message) {
    return null;
  }

  return (
    <p
      className={tone === "error" ? "error" : "success"}
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      {message}
    </p>
  );
}
