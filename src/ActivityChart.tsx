const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' });
const number = new Intl.NumberFormat();

export function ActivityChart({ values, compact = false }: { values: number[]; compact?: boolean }) {
  const max = Math.max(1, ...values);
  const months = values.map((_, index) => monthFormat.format(Date.UTC(2024, index)));
  return (
    <div className={`activity-chart${compact ? ' compact' : ''}`} role="img" aria-label={`Recorded activity by month: ${values.map((total, index) => `${months[index]} ${number.format(total)}`).join(', ')}`}>
      {values.map((total, index) => (
        <div className="chart-column" key={index} title={`${months[index]}: ${number.format(total)}`}>
          <div className="chart-track">
            <span className="chart-bar" style={{ height: `${total / max * 100}%`, animationDelay: `${index * 22}ms` }} />
          </div>
          {!compact && <span>{months[index]}</span>}
        </div>
      ))}
    </div>
  );
}
