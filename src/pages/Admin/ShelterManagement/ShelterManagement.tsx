import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusSquare, Search } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { ConfirmDialog } from '../../../components/ConfirmDialog/ConfirmDialog';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import { formatDate } from '../../../utils/formatters';
import './ShelterManagement.css';

interface PendingAction {
  shelterId: string;
  shelterName: string;
  action: string;
  label: string;
}

export function ShelterManagement() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');
  const [archivedFilter, setArchivedFilter] = useState('false');
  const [page, setPage] = useState(1);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-shelters', search, verificationFilter, archivedFilter, page],
    queryFn: () =>
      adminService.listShelters({
        search: search || undefined,
        verification_status: verificationFilter || undefined,
        is_archived: archivedFilter,
        page,
      }),
  });

  const actionMutation = useMutation({
    mutationFn: ({ shelterId, action, reason }: { shelterId: string; action: string; reason?: string }) =>
      adminService.shelterAction(shelterId, action, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-shelters'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setFeedback({ type: 'success', text: `Shelter action "${pendingAction?.label}" completed.` });
      setPendingAction(null);
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: getApiErrorMessage(err) });
      setPendingAction(null);
    },
  });

  const shelters = data?.results || [];
  const totalCount = data?.count || 0;

  return (
    <div className="dash-section">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">Registered Shelters</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Register, verify, publish, suspend, archive, and assign administrators to shelters.
          </p>
        </div>
        <Link to="/admin/shelters/register">
          <Button size="sm" variant="primary">
            <PlusSquare className="h-4 w-4 mr-1.5" /> Register New Shelter
          </Button>
        </Link>
      </div>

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
            placeholder="Search shelter name, email, contact..."
            className="dash-input dash-input--with-icon w-full"
          />
        </div>
        <select
          value={verificationFilter}
          onChange={(e) => {
            setVerificationFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Verification Statuses</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
          <option value="unverified">Unverified</option>
          <option value="suspended">Suspended</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={archivedFilter}
          onChange={(e) => {
            setArchivedFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="false">Active & Non-Archived</option>
          <option value="true">Archived Shelters</option>
        </select>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : shelters.length === 0 ? (
        <EmptyState title="No shelters found" description="Adjust your search or filters, or register a new shelter." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Shelter</th>
                <th>Owner / Contact</th>
                <th>Location</th>
                <th>Verification</th>
                <th>Publication</th>
                <th>Animals</th>
                <th>Registered</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shelters.map((s: any) => (
                <tr key={s.id}>
                  <td>
                    <div className="font-bold text-[var(--text-main)]">{s.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{s.organization_type}</div>
                  </td>
                  <td>
                    <div>{s.contact_person || s.owner_detail?.full_name || '—'}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{s.email || s.phone_number || '—'}</div>
                  </td>
                  <td>{s.city_detail?.name || 'Cebu'}</td>
                  <td>
                    <StatusBadge status={s.verification_status} />
                  </td>
                  <td>
                    <StatusBadge status={s.is_public ? 'public' : 'draft'} label={s.is_public ? 'Published' : 'Unpublished'} />
                  </td>
                  <td className="font-bold">{s.animals_count ?? 0}</td>
                  <td className="text-[11px] text-[var(--text-muted)]">{formatDate(s.created_at)}</td>
                  <td>
                    <div className="shelter-mgmt__actions">
                      <Link to={`/admin/shelters/${s.id}/edit`} className="shelter-mgmt__btn">
                        Edit
                      </Link>
                      <Link to={`/admin/shelters/${s.id}/accounts`} className="shelter-mgmt__btn">
                        Admins ({s.administrators_detail?.length || 0})
                      </Link>
                      <Link to={`/admin/animals?shelter=${s.id}`} className="shelter-mgmt__btn">
                        Animals
                      </Link>
                      {s.verification_status !== 'verified' && s.verification_status !== 'suspended' && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              shelterId: s.id,
                              shelterName: s.name,
                              action: 'verify',
                              label: 'Verify Shelter',
                            })
                          }
                          className="shelter-mgmt__btn"
                        >
                          Verify
                        </button>
                      )}
                      {s.verification_status === 'verified' && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              shelterId: s.id,
                              shelterName: s.name,
                              action: s.is_public ? 'unpublish' : 'publish',
                              label: s.is_public ? 'Unpublish Shelter' : 'Publish Shelter',
                            })
                          }
                          className="shelter-mgmt__btn"
                        >
                          {s.is_public ? 'Unpublish' : 'Publish'}
                        </button>
                      )}
                      {s.verification_status !== 'suspended' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              shelterId: s.id,
                              shelterName: s.name,
                              action: 'suspend',
                              label: 'Suspend Shelter',
                            })
                          }
                          className="shelter-mgmt__btn shelter-mgmt__btn--danger"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              shelterId: s.id,
                              shelterName: s.name,
                              action: 'reactivate',
                              label: 'Reactivate Shelter',
                            })
                          }
                          className="shelter-mgmt__btn"
                        >
                          Reactivate
                        </button>
                      )}
                      {!s.is_archived && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              shelterId: s.id,
                              shelterName: s.name,
                              action: 'archive',
                              label: 'Archive Shelter',
                            })
                          }
                          className="shelter-mgmt__btn shelter-mgmt__btn--danger"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalCount > 15 && (
        <div className="dash-pagination">
          <span>
            Showing page {page} ({totalCount} total shelters)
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

      <ConfirmDialog
        open={!!pendingAction}
        title={pendingAction?.label || 'Confirm Action'}
        message={`Are you sure you want to perform "${pendingAction?.label}" on ${pendingAction?.shelterName}? This action will be recorded in the audit log.`}
        confirmLabel={pendingAction?.label || 'Confirm'}
        variant={pendingAction?.action === 'suspend' || pendingAction?.action === 'archive' ? 'danger' : 'primary'}
        isLoading={actionMutation.isPending}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (pendingAction) {
            const reason = ['suspend', 'reactivate'].includes(pendingAction.action) ? window.prompt('Administrative reason (required):') : '';
            if (['suspend', 'reactivate'].includes(pendingAction.action) && !reason?.trim()) return;
            actionMutation.mutate({ shelterId: pendingAction.shelterId, action: pendingAction.action, reason: reason || '' });
          }
        }}
      />
    </div>
  );
}

