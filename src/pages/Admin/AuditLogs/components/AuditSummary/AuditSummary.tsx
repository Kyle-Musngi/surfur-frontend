import { Activity, AlertTriangle, Building2, UserCheck } from 'lucide-react';
import { StatCard } from '../../../../../components/StatCard/StatCard';
import './AuditSummary.css';

interface AuditSummaryProps {
  summary?: {
    total_activities?: number;
    account_changes?: number;
    shelter_activities?: number;
    stray_report_activities?: number;
  };
}

export function AuditSummary({ summary }: AuditSummaryProps) {
  return (
    <div className="audit-summary-grid">
      <StatCard
        label="Total Activities"
        value={summary?.total_activities ?? 0}
        subtitle="Matching current filters"
        icon={<Activity className="h-5 w-5" />}
        tone="pink"
      />
      <StatCard
        label="Account Changes"
        value={summary?.account_changes ?? 0}
        subtitle="Activations, resets & updates"
        icon={<UserCheck className="h-5 w-5" />}
        tone="amber"
      />
      <StatCard
        label="Shelter Management"
        value={summary?.shelter_activities ?? 0}
        subtitle="Registrations, verifications & status"
        icon={<Building2 className="h-5 w-5" />}
        tone="blue"
      />
      <StatCard
        label="Stray Report Activities"
        value={summary?.stray_report_activities ?? 0}
        subtitle="Assignments & rescue updates"
        icon={<AlertTriangle className="h-5 w-5" />}
        tone="green"
      />
    </div>
  );
}

