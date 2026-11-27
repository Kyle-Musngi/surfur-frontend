import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileText,
  KeyRound,
  PawPrint,
  Settings,
  User,
} from 'lucide-react';
import {
  buildAuditDescription,
  formatAuditTimestamp,
  getAuditActionMeta,
  type AuditIconKey,
  type AuditLogRecord,
} from '../../utils/auditFormatters';
import { AuditLogDetails } from '../../pages/Admin/AuditLogs/components/AuditLogDetails/AuditLogDetails';
import './RecentSystemActivity.css';

interface RecentSystemActivityProps {
  activities: AuditLogRecord[];
  limit?: number;
}

function renderIcon(icon: AuditIconKey) {
  const cls = 'h-4 w-4';
  switch (icon) {
    case 'check':
      return <CheckCircle2 className={cls} />;
    case 'key':
      return <KeyRound className={cls} />;
    case 'alert':
      return <AlertTriangle className={cls} />;
    case 'building':
      return <Building2 className={cls} />;
    case 'paw':
      return <PawPrint className={cls} />;
    case 'file':
      return <FileText className={cls} />;
    case 'settings':
      return <Settings className={cls} />;
    case 'user':
      return <User className={cls} />;
    default:
      return <Activity className={cls} />;
  }
}

export function RecentSystemActivity({ activities, limit = 5 }: RecentSystemActivityProps) {
  const [selected, setSelected] = useState<AuditLogRecord | null>(null);
  const items = Array.isArray(activities) ? activities.slice(0, limit) : [];

  return (
    <div className="dash-panel">
      <div className="dash-panel__header">
        <div>
          <h2 className="dash-panel__title">Recent System Activity</h2>
          <p className="text-[11px] text-[var(--text-muted)]">
            Latest {limit} administrative and platform events
          </p>
        </div>
        <Link to="/admin/audit-logs" className="text-xs font-bold text-[#F4435A] hover:underline">
          View Full Audit Logs →
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)] py-6 text-center">No recent system activity.</p>
      ) : (
        <div className="recent-activity-list">
          {items.map((log) => {
            const actionMeta = getAuditActionMeta(log.action, log.metadata);
            const description = buildAuditDescription(log);
            const ts = formatAuditTimestamp(log.timestamp, false);
            const actorDisplay = log.actor_name || log.actor_email || 'System';

            return (
              <button
                key={log.id}
                type="button"
                onClick={() => setSelected(log)}
                className="recent-activity-row"
              >
                <div className="recent-activity-row__left">
                  <div className={`recent-activity-row__icon recent-activity-row__icon--${actionMeta.tone}`}>
                    {renderIcon(actionMeta.icon)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-[var(--text-main)]">
                      {actionMeta.label}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2">
                      <span className="font-semibold text-[var(--text-main)]">{actorDisplay}</span> · {description}
                    </p>
                  </div>
                </div>
                <div className="recent-activity-row__time">
                  <div className="text-xs font-bold text-[var(--text-main)]">{ts.time}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{ts.date}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <AuditLogDetails log={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

