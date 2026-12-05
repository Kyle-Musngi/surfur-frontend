import { AdministrativeAlerts } from '../../../components/Complaints/AdministrativeAlerts';
import { SafeImage } from '../../../components/SafeImage/SafeImage';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { resolveMediaUrl } from '../../../utils/media';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import { formatDate } from '../../../utils/formatters';
import './StrayReportManagement.css';

export function StrayReportManagement() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [reporterTypeFilter, setReporterTypeFilter] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<any | null>(null);
  const [notes, setNotes] = useState('');
  const [publicNote, setPublicNote] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [assignedShelterId, setAssignedShelterId] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: sheltersData } = useQuery({
    queryKey: ['admin-shelters-filter'],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-stray-reports', search, statusFilter, reporterTypeFilter, verifiedFilter, page],
    queryFn: () =>
      adminService.listStrayReports({
        search: search || undefined,
        status: statusFilter || undefined,
        reporter_type: reporterTypeFilter || undefined,
        contact_verified: verifiedFilter || undefined,
        page,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, any> }) =>
      adminService.updateStrayReport(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stray-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setEditing(null);
      setPublicNote('');
      setFeedback({ type: 'success', text: 'Stray report updated and reporter notified.' });
    },
    onError: (err) => setFeedback({ type: 'error', text: getApiErrorMessage(err) }),
  });

  const reports = data?.results || [];
  const shelters = sheltersData?.results || [];
  const totalCount = data?.count || 0;

  return (
    <div className="dash-section">
      <AdministrativeAlerts resource="stray_report" />
      {feedback && (
        <div className={`dash-alert-banner ${feedback.type === 'success' ? 'dash-alert-banner--success' : 'dash-alert-banner--danger'}`}>
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="dash-toolbar">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search report #, description, location..."
            className="dash-input dash-input--with-icon w-full"
          />
        </div>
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
          <option value="assigned">Assigned to Rescue Team / Shelter</option>
          <option value="rescue_in_progress">Rescue in Progress</option>
          <option value="rescued">Successfully Rescued</option>
          <option value="resolved">Resolved</option>
          <option value="unable_to_locate">Unable to Locate</option>
          <option value="duplicate">Duplicate Report</option>
          <option value="rejected">Rejected / Invalid</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={reporterTypeFilter}
          onChange={(e) => {
            setReporterTypeFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Reporter Types</option>
          <option value="registered">Registered User</option>
          <option value="guest">Guest Reporter</option>
        </select>
        <select
          value={verifiedFilter}
          onChange={(e) => {
            setVerifiedFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Contact Verification</option>
          <option value="true">Contact Verified</option>
          <option value="false">Pending Verification</option>
        </select>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : reports.length === 0 ? (
        <EmptyState title="No stray reports found" description="No reports match the current filters." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Report #</th>
                <th>Reporter & Verification</th>
                <th>Animal / Urgency</th>
                <th>Location</th>
                <th>Assigned Shelter</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r: any) => {
                const imgUrl = resolveMediaUrl(r.photo_url || r.image_urls?.[0]);
                return (
                  <tr key={r.id}>
                    <td>
                      {imgUrl ? (
                        <SafeImage
                          src={imgUrl}
                          alt={r.report_number}
                          className="stray-thumb"
                          onClick={() => setLightboxUrl(imgUrl)}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="stray-thumb-placeholder">No Photo</div>
                      )}
                    </td>
                    <td className="font-mono font-bold text-xs">
                      {r.report_number}
                      {r.is_potential_duplicate && (
                        <div className="mt-1">
                          <StatusBadge status="pending" label="Potential Duplicate" />
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="font-semibold text-xs">{r.reporter_name || 'Anonymous'}</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <StatusBadge
                          status={r.reporter_type === 'registered' ? 'under_review' : 'draft'}
                          label={r.reporter_type === 'registered' ? 'Registered User' : 'Guest Reporter'}
                        />
                        <StatusBadge
                          status={r.contact_verified ? 'verified' : 'pending'}
                          label={r.contact_verified ? 'Verified' : 'Unverified'}
                        />
                      </div>
                    </td>
                    <td>
                      <div className="font-semibold capitalize">{r.animal_type}</div>
                      <StatusBadge status={r.urgency === 'critical' || r.urgency === 'high' ? 'rejected' : 'pending'} label={r.urgency} />
                    </td>
                    <td>
                      <div>{r.city_name || 'Cebu'}</div>
                      <div className="text-[11px] text-[var(--text-muted)] max-w-xs truncate">{r.location_description}</div>
                    </td>
                    <td className="text-xs">{r.assigned_organization_name || '—'}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="text-[11px] text-[var(--text-muted)]">{formatDate(r.created_at)}</td>
                    <td>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditing(r);
                          setNewStatus(r.status);
                          setNotes(r.resolution_notes || '');
                          setPublicNote('');
                          setAssignedShelterId(r.assigned_organization || '');
                        }}
                      >
                        Review / Update
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="dash-panel space-y-4">
          <div className="dash-panel__header">
            <h3 className="dash-panel__title">Review Stray Report {editing.report_number}</h3>
            <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
              Close
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <p><strong>Reporter:</strong> {editing.reporter_name || 'Anonymous'}</p>
              <p><strong>Contact:</strong> {editing.reporter_phone || '—'} · {editing.reporter_email || '—'}</p>
              <p><strong>Condition:</strong> {editing.animal_condition || '—'}</p>
              <p><strong>Description:</strong> {editing.animal_description}</p>
            </div>
            <div>
              {resolveMediaUrl(editing.photo_url || editing.image_urls?.[0]) ? (
                <SafeImage
                  src={resolveMediaUrl(editing.photo_url || editing.image_urls?.[0])!}
                  alt={editing.report_number}
                  className="max-h-44 rounded-xl border border-[var(--border-color)] object-cover cursor-pointer"
                  onClick={() => setLightboxUrl(resolveMediaUrl(editing.photo_url || editing.image_urls?.[0]))}
                />
              ) : (
                <div className="stray-thumb-placeholder w-36 h-28">No Photo Attached</div>
              )}
            </div>
            <div className="space-y-2">
              <p className="font-bold text-[var(--text-muted)] uppercase text-[11px]">Status History</p>
              {(editing.status_history || []).length === 0 ? (
                <p className="text-[var(--text-muted)]">No status history recorded.</p>
              ) : (
                <div className="stray-timeline">
                  {editing.status_history.map((h: any) => (
                    <div key={h.id} className="stray-timeline__item">
                      <span className="stray-timeline__dot" />
                      <StatusBadge status={h.new_status} />
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{formatDate(h.timestamp)}</div>
                      {h.public_note && <p className="mt-0.5">{h.public_note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="dash-form-grid">
            <div>
              <label className="dash-field-label">Status</label>
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="dash-select w-full">
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="assigned">Assigned to Rescue Team / Shelter</option>
                <option value="rescue_in_progress">Rescue in Progress</option>
                <option value="rescued">Successfully Rescued</option>
                <option value="resolved">Resolved</option>
                <option value="unable_to_locate">Unable to Locate</option>
                <option value="duplicate">Duplicate Report</option>
                <option value="rejected">Rejected / Invalid Report</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="dash-field-label">Assign to Registered Shelter</label>
              <select value={assignedShelterId} onChange={(e) => setAssignedShelterId(e.target.value)} className="dash-select w-full">
                <option value="">Unassigned</option>
                {shelters.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="dash-field-label">Public Status Update Note (Visible to reporter)</label>
              <input
                type="text"
                value={publicNote}
                onChange={(e) => setPublicNote(e.target.value)}
                placeholder="Update shown on reporter timeline..."
                className="dash-input w-full"
              />
            </div>
            <div>
              <label className="dash-field-label">Internal Admin Notes (Private)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="dash-input w-full"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              isLoading={updateMutation.isPending}
              onClick={() =>
                updateMutation.mutate({
                  id: editing.id,
                  payload: {
                    status: newStatus,
                    assigned_organization: assignedShelterId || null,
                    resolution_notes: notes,
                    public_note: publicNote,
                  },
                })
              }
            >
              Save Report Update
            </Button>
          </div>
        </div>
      )}

      {totalCount > 15 && (
        <div className="dash-pagination">
          <span>
            Page {page} ({totalCount} reports)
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

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-90 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white cursor-pointer"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close image preview"
          >
            <X className="h-5 w-5" />
          </button>
          <SafeImage
            src={lightboxUrl}
            alt="Stray report preview"
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
