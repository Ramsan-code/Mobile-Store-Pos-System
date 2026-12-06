import { usePreferences } from '../locales/Preferences';
import { money } from '../utils/presentation';

export default function SalesChart({ points }: { points: { key: string; label: string; amount: number }[] }) {
  const { t } = usePreferences();

  const max = Math.max(1, ...points.map((point) => point.amount));
  if (!points.some((point) => point.amount > 0)) {
    return <p className="chart-empty-state">{t("No sales recorded in this period.")}</p>;
  }
  return <ul className="business-chart" aria-label={t("Sales totals by day")}>
    {points.map(({ key, label, amount }) => <li key={key}>
      <div className="business-chart-track" title={`${label}: ${money(amount)}`}>
        <span style={{ height: `${amount / max * 100}%` }} />
      </div>
      <span aria-hidden="true">{label}</span>
      <span className="sr-only">{label}, {money(amount)}</span>
    </li>)}
  </ul>;
}
