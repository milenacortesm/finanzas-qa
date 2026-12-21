type Props = { label: string; value: number; currency?: string };

export function MetricCard({ label, value, currency = "EUR" }: Props) {
  const formatted = new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(value);

  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong className={value < 0 ? "negative" : ""}>{formatted}</strong>
    </article>
  );
}
