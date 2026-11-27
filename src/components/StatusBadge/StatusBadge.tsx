import './StatusBadge.css';

interface StatusBadgeProps {
  status: string;
  label?: string;
}

const TONE_MAP: Record<string, string> = {
  verified: 'success',
  active: 'success',
  available: 'success',
  approved: 'success',
  completed: 'success',
  resolved: 'success',
  public: 'success',
  pending: 'warning',
  submitted: 'warning',
  under_review: 'info',
  visit_requested: 'info',
  more_info: 'warning',
  hold: 'warning',
  referred: 'info',
  assistance_arranged: 'info',
  suspended: 'danger',
  rejected: 'danger',
  declined: 'danger',
  inactive: 'danger',
  unavailable: 'danger',
  archived: 'neutral',
  unverified: 'neutral',
  withdrawn: 'neutral',
  draft: 'neutral',
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const key = (status || '').toLowerCase();
  const tone = TONE_MAP[key] || 'neutral';
  const text = label || (status || 'Unknown').replace(/_/g, ' ');

  return <span className={`status-badge status-badge--${tone}`}>{text}</span>;
}

