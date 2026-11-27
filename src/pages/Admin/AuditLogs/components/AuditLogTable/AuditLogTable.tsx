import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  KeyRound,
  PawPrint,
  Settings,
  User,
} from 'lucide-react';
import {
  buildAuditDescription,
  formatAuditRole,
  formatAuditTimestamp,
  formatResourceType,
  getAuditActionMeta,
  getInitials,
  type AuditIconKey,
  type AuditLogRecord,
} from '../../../../../utils/auditFormatters';
import { Button } from '../../../../../components/Button/Button';
import './AuditLogTable.css';

interface AuditLogTableProps {
  logs: AuditLogRecord[];
  onSelect: (log: AuditLogRecord) => void;
}

function renderActionIcon(icon: AuditIconKey) {
  const cls = 'h-3.5 w-3.5 shrink-0';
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

export function AuditLogTable({ logs, onSelect }: AuditLogTableProps) {
  return (
    <div className="dash-table-wrap">
      <table className="dash-table">
        <thead>
          <tr>
            <th>Date & Time</th>
            <th>Performed By</th>
            <th>Action</th>
            <th>Resource</th>
            <th>Description</th>
            <th>View Details</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => {
            const ts = formatAuditTimestamp(log.timestamp, false);
            const actionMeta = getAuditActionMeta(log.action, log.metadata);
            const description = buildAuditDescription(log);
            const actorDisplay = log.actor_name || log.actor_email || 'System';

            return (
              <tr key={log.id} className="hover:bg-[var(--bg-surface-subtle)]/50 transition-colors">
                <td className="whitespace-nowrap">
                  <div className="font-semibold text-[var(--text-main)]">{ts.date}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{ts.time}</div>
                </td>
                <td>
                  <div className="audit-actor">
                    <div className="audit-actor__avatar">{getInitials(actorDisplay)}</div>
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--text-main)] truncate">{actorDisplay}</div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">
                        {formatAuditRole(log.actor_role)}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`audit-action-pill audit-action-pill--${actionMeta.tone}`}>
                    {renderActionIcon(actionMeta.icon)}
                    <span>{actionMeta.label}</span>
                  </span>
                </td>
                <td>
                  <div className="font-semibold text-[var(--text-main)]">
                    {log.resource_name || formatResourceType(log.resource_type)}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {formatResourceType(log.resource_type)}
                  </div>
                </td>
                <td className="max-w-xs">
                  <p className="text-xs text-[var(--text-main)] line-clamp-2" title={description}>
                    {description}
                  </p>
                </td>
                <td>
                  <Button size="sm" variant="outline" onClick={() => onSelect(log)}>
                    <Eye className="h-3.5 w-3.5 mr-1" /> View Details
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

