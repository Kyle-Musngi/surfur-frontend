import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, Search } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import { formatDate } from '../../../utils/formatters';
import './AdoptionMonitoring.css';

export function AdoptionMonitoring() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [shelterId, setShelterId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const { data: sheltersData } = useQuery({
    queryKey: ['admin-shelters-filter'],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-adoptions-monitoring', search, statusFilter, shelterId, dateFrom, dateTo, page],
    queryFn: () =>
      adminService.listAdoptions({
        search: search || undefined,
        status: statusFilter || undefined,
        shelter: shelterId || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page,
      }),
  });

  const applications = data?.results || [];
  const shelters = sheltersData?.results || [];
  const totalCount = data?.count || 0;

  return (
    <div className="dash-section">
      <div className="dash-alert-banner dash-alert-banner--warning">
        <Eye className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Read-Only Monitoring:</strong> All adoption approvals, rejections, and completions are handled exclusively by the respective Shelter Administrator. Applicant verification documents are hidden to protect personal privacy.
        </span>
      </div>

      <div className="dash-toolbar">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reference #, applicant, pet..."
            className="dash-input dash-input--with-icon w-full"
          />
        </div>
        <select
          value={shelterId}
          onChange={(e) => {
            setShelterId(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Shelters</option>
          {shelters.map((s: any) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="visit_requested">Visit Requested</option>
          <option value="approved">Approved</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="declined">Declined</option>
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
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : applications.length === 0 ? (
        <EmptyState title="No adoption applications found" description="Adjust your filters to view application records." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Applicant</th>
                <th>Pet</th>
                <th>Shelter</th>
                <th>Status</th>
                <th>Reviewed By</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app: any) => (
                <tr key={app.id}>
                  <td className="font-mono text-xs font-bold">{app.reference_number}</td>
                  <td>
                    <div className="font-semibold">{app.applicant_name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{app.applicant_city || '—'}</div>
                  </td>
                  <td>
                    <span className="font-bold">{app.pet_name}</span>{' '}
                    <span className="text-[11px] text-[var(--text-muted)] capitalize">({app.pet_species})</span>
                  </td>
                  <td>{app.shelter_name}</td>
                  <td>
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="text-xs">{app.reviewer_name || '—'}</td>
                  <td className="text-[11px] text-[var(--text-muted)]">{formatDate(app.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalCount > 15 && (
        <div className="dash-pagination">
          <span>
            Page {page} ({totalCount} applications)
          </span>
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
    </div>
  );
}

