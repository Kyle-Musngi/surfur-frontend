import './SimpleCharts.css';

interface BarItem {
  label: string;
  value: number;
}

interface HorizontalBarChartProps {
  title: string;
  items: BarItem[];
  tone?: 'pink' | 'green';
  emptyMessage?: string;
}

export function HorizontalBarChart({
  title,
  items,
  tone = 'pink',
  emptyMessage = 'No data available for this period.',
}: HorizontalBarChartProps) {
  const safeItems = Array.isArray(items) ? items : [];
  const max = Math.max(...safeItems.map((i) => i.value || 0), 0);

  return (
    <div className="chart-card">
      <h3 className="chart-card__title">{title}</h3>
      {safeItems.length === 0 || max === 0 ? (
        <div className="chart-empty">{emptyMessage}</div>
      ) : (
        <div className="bar-list">
          {safeItems.map((item) => {
            const pct = Math.max(4, Math.round(((item.value || 0) / max) * 100));
            return (
              <div key={item.label}>
                <div className="bar-row__meta">
                  <span className="capitalize truncate pr-2">{item.label.replace(/_/g, ' ')}</span>
                  <span className="font-bold">{item.value}</span>
                </div>
                <div className="bar-row__track">
                  <div
                    className={`bar-row__fill ${tone === 'green' ? 'bar-row__fill--green' : ''}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

