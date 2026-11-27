import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, RotateCcw, Search } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import type { AuditLogRecord } from '../../../utils/auditFormatters';
import { AuditSummary } from './components/AuditSummary/AuditSummary';
import { AuditLogTable } from './components/AuditLogTable/AuditLogTable';
import { AuditLogDetails } from './components/AuditLogDetails/AuditLogDetails';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import './AuditLogs.css';

export function AuditLogs() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [actorRole, setActorRole] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);
  const [exporting, setExporting] = useState(false);

  const hasActiveFilters = Boolean(search || action || actorRole || resourceType || dateFrom || dateTo);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-audit-logs', search, action, actorRole, resourceType, dateFrom, dateTo, page, pageSize],
    queryFn: () =>
      adminService.listAuditLogs({
        search: search || undefined,
        action: action || undefined,
        actor_role: actorRole || undefined,
        resource_type: resourceType || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page,
        page_size: pageSize,
      }),
  });

  const logs: AuditLogRecord[] = data?.results || [];
  const totalCount: number = data?.count || 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const clearFilters = () => {
    setSearch('');
    setAction('');
    setActorRole('');
    setResourceType('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await adminService.exportAuditLogsCsv({
        search: search || undefined,
        action: action || undefined,
        actor_role: actorRole || undefined,
        resource_type: resourceType || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'surfur-audit-logs.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="dash-section">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[var(--text-main)]">Audit Logs</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Monitor administrative actions, account changes, and system activity across SurFur.
          </p>
        </div>
        <Button size="sm" variant="outline" isLoading={exporting} onClick={handleExportCsv}>
          <Download className="h-4 w-4 mr-1.5" /> Export CSV
        </Button>
      </div>

      {/* Summary Cards */}
      <AuditSummary summary={data?.summary} />

      {/* Search & Filters */}
      <div className="dash-toolbar">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search actor name, email, or resource..."
            className="dash-input dash-input--with-icon w-full"
          />
        </div>

        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="dash-select"
          aria-label="Filter by action"
        >
          <option value="">All Actions</option>
          <option value="shelter_registered">Shelter Registered</option>
          <option value="shelter_verify">Shelter Verified</option>
          <option value="shelter_suspend">Shelter Suspended</option>
          <option value="shelter_updated">Shelter Updated</option>
          <option value="user_activated">Account Activated</option>
          <option value="user_deactivated">Account Deactivated</option>
          <option value="user_password_reset_initiated">Password Reset Requested</option>
          <option value="stray_report_updated">Rescue Status Updated</option>
          <option value="stray_report_rescue_updated">Rescue Progress Updated</option>
          <option value="animal_created">Animal Listing Created</option>
          <option value="adoption_status_updated">Adoption Status Updated</option>
          <option value="platform_settings_updated">Platform Settings Updated</option>
        </select>

        <select
          value={actorRole}
          onChange={(e) => {
            setActorRole(e.target.value);
            setPage(1);
          }}
          className="dash-select"
          aria-label="Filter by actor role"
        >
          <option value="">All Roles</option>
          <option value="platform_admin">Platform Administrator</option>
          <option value="shelter_admin">Shelter Administrator</option>
          <option value="adopter">Regular Adopter</option>
          <option value="system">Automated System</option>
        </select>

        <select
          value={resourceType}
          onChange={(e) => {
            setResourceType(e.target.value);
            setPage(1);
          }}
          className="dash-select"
          aria-label="Filter by resource type"
        >
          <option value="">All Resources</option>
          <option value="Shelter">Shelter</option>
          <option value="User">User Account</option>
          <option value="Pet">Animal Listing</option>
          <option value="AdoptionInquiry">Adoption Application</option>
          <option value="StrayReport">Stray Report</option>
          <option value="PlatformSetting">System Settings</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="dash-input"
          aria-label="From date"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="dash-input"
          aria-label="To date"
        />

        {hasActiveFilters && (
          <Button size="sm" variant="outline" onClick={clearFilters}>
            <RotateCcw className="h-3.5 w-3.5 mr-1" /> Clear Filters
          </Button>
        )}
      </div>

      {/* Table / States */}
      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <div className="dash-panel text-center space-y-3 py-10">
          <p className="text-sm font-bold text-[#DC2626]">Unable to load audit logs. Please try again.</p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'No activities match your selected filters.' : 'No audit activities found.'}
          description={
            hasActiveFilters
              ? 'Try clearing or adjusting your search, role, action, or date filters.'
              : 'Administrative and shelter actions will appear here as they occur.'
          }
        />
      ) : (
        <AuditLogTable logs={logs} onSelect={setSelectedLog} />
      )}

      {/* Pagination */}
      {totalCount > 0 && (
        <div className="dash-pagination">
          <div className="flex items-center gap-3">
            <span>
              Page {page} of {totalPages} ({totalCount} total records)
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="dash-select"
              aria-label="Records per page"
            >
              <option value={10}>10 per page</option>
              <option value={25}>25 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button size="sm" variant="outline" disabled={!data?.next} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      <AuditLogDetails log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  );
}
