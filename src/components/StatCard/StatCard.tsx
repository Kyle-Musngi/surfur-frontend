import React from 'react';
import './StatCard.css';

interface StatCardProps {
  label: string;
  value: number | string | null | undefined;
  subtitle?: string;
  icon?: React.ReactNode;
  tone?: 'pink' | 'green' | 'amber' | 'blue';
}

export function StatCard({ label, value, subtitle, icon, tone = 'pink' }: StatCardProps) {
  const displayValue = value === null || value === undefined || Number.isNaN(value) ? '—' : value;

  return (
    <div className="stat-card">
      <div className="min-w-0">
        <p className="stat-card__label">{label}</p>
        <p className="stat-card__value">{displayValue}</p>
        {subtitle && <p className="stat-card__sub">{subtitle}</p>}
      </div>
      {icon && <div className={`stat-card__icon stat-card__icon--${tone}`}>{icon}</div>}
    </div>
  );
}

