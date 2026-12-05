import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  buildAuditDescription,
  formatAuditRole,
  formatAuditTimestamp,
  formatResourceType,
  getAuditActionMeta,
  type AuditLogRecord,
} from '../../../../../utils/auditFormatters';
import { StatusBadge } from '../../../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../../../components/Button/Button';
import './AuditLogDetails.css';

interface AuditLogDetailsProps {
  log: AuditLogRecord | null;
  onClose: () => void;
}

export function AuditLogDetails({ log, onClose }: AuditLogDetailsProps) {
  useEffect(() => {
    if (!log) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [log, onClose]);

  if (!log) return null;

  const actionMeta = getAuditActionMeta(log.action, log.metadata);
  const ts = formatAuditTimestamp(log.timestamp, true);
  const description = buildAuditDescription(log);
  const metaEntries =
    log.metadata && typeof log.metadata === 'object'
      ? Object.entries(log.metadata).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      : [];

  return (
    <div className="audit-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="audit-details-title" onClick={onClose}>
      <div className="audit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="audit-modal__header">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Audit Record #{log.id}
            </p>
            <h3 id="audit-details-title" className="text-lg font-black text-[var(--text-main)] mt-0.5">
              {actionMeta.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[var(--border-color)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            aria-label="Close audit details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 p-3.5 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-color)] text-xs leading-relaxed">
          <strong className="block text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Activity Summary
          </strong>
          <span>{description}</span>
          {(log.resource_type === 'Complaint' || log.metadata?.report_id) && <Link onClick={onClose} className="block mt-2 underline" to={`/admin/shelter-reports/${log.resource_type === 'Complaint' ? log.resource_id : log.metadata?.report_id}`}>Open complaint investigation</Link>}
        </div>

        <div className="audit-modal__grid">
          <div>
            <div className="audit-modal__field-label">Action</div>
            <div className="audit-modal__field-value">
              <StatusBadge
                status={
                  actionMeta.tone === 'success'
                    ? 'verified'
                    : actionMeta.tone === 'warning'
                    ? 'pending'
                    : actionMeta.tone === 'danger'
                    ? 'suspended'
                    : actionMeta.tone === 'info'
                    ? 'under_review'
                    : 'draft'
                }
                label={actionMeta.label}
              />
            </div>
          </div>

          <div>
            <div className="audit-modal__field-label">Date & Time (Asia/Manila)</div>
            <div className="audit-modal__field-value">
              {ts.date} · {ts.time}
            </div>
          </div>

          <div>
            <div className="audit-modal__field-label">Performed By</div>
            <div className="audit-modal__field-value">
              {log.actor_name || log.actor_email || 'System'}
              <div className="text-[11px] text-[var(--text-muted)] font-normal">
                {formatAuditRole(log.actor_role)}
                {log.actor_email ? ` · ${log.actor_email}` : ''}
              </div>
            </div>
          </div>

          <div>
            <div className="audit-modal__field-label">Affected Resource</div>
            <div className="audit-modal__field-value">
              {log.resource_name || formatResourceType(log.resource_type)}
              <div className="text-[11px] text-[var(--text-muted)] font-normal">
                {formatResourceType(log.resource_type)}
                {log.resource_id ? ` · ID: ${log.resource_id}` : ''}
              </div>
            </div>
          </div>
        </div>

        {metaEntries.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[var(--border-color)] space-y-2">
            <div className="audit-modal__field-label">Recorded Details</div>
            <div className="audit-modal__grid mt-2">
              {metaEntries.map(([k, v]) => (
                <div key={k} className="p-2.5 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-color)]">
                  <div className="audit-modal__field-label">{k.replace(/_/g, ' ')}</div>
                  <div className="audit-modal__field-value text-xs">
                    {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

