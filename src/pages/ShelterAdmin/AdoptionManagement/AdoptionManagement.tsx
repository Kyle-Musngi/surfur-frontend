import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { extractResults } from '../../../utils/apiHelpers';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import { formatDate } from '../../../utils/formatters';
import './AdoptionManagement.css';

export function AdoptionManagement() {
  const { user } = useAuth();
  const shelterSlug = user?.assigned_shelter?.slug || '';
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<any | null>(null);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shelter-adoptions-mgmt', shelterSlug],
    queryFn: () => shelterAdminService.listMyAdoptions(shelterSlug),
    enabled: !!shelterSlug,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: string; notes?: string }) =>
      shelterAdminService.updateAdoptionStatus(id, { status, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shelter-adoptions-mgmt', shelterSlug] });
      queryClient.invalidateQueries({ queryKey: ['my-shelter-stats'] });
      setSelected(null);
      setNotes('');
      setFeedback({ type: 'success', text: 'Adoption application status updated.' });
    },
    onError: (err) => setFeedback({ type: 'error', text: getApiErrorMessage(err) }),
  });

  if (!shelterSlug) {
    return (
      <div className="dash-alert-banner dash-alert-banner--warning">
        <span>No shelter assigned to your account. Contact the SurFur Platform Administrator.</span>
      </div>
    );
  }

  const allApps = extractResults<any>(data);
  const activeApps = allApps.filter((a) => !['completed', 'rejected', 'declined', 'withdrawn'].includes(a.status));

  return (
    <div className="dash-section">
      {feedback && (
        <div className={`dash-alert-banner ${feedback.type === 'success' ? 'dash-alert-banner--success' : 'dash-alert-banner--danger'}`}>
          <span>{feedback.text}</span>
        </div>
      )}

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : activeApps.length === 0 ? (
        <EmptyState title="No active adoption applications" description="New adoption inquiries for your shelter's animals will appear here." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Ref #</th>
                <th>Applicant</th>
                <th>Pet</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {activeApps.map((app: any) => (
                <tr key={app.id}>
                  <td className="font-mono text-xs font-bold">{app.reference_number}</td>
                  <td>
                    <div className="font-semibold">{app.applicant_name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{app.applicant_email} · {app.applicant_phone || '—'}</div>
                  </td>
                  <td className="font-bold">{app.pet_name}</td>
                  <td>
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="text-[11px] text-[var(--text-muted)]">{formatDate(app.created_at)}</td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelected(app);
                        setNotes(app.shelter_notes || '');
                      }}
                    >
                      Review
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="dash-panel space-y-4">
          <div className="dash-panel__header">
            <h3 className="dash-panel__title">
              Application {selected.reference_number} — {selected.applicant_name} for {selected.pet_name}
            </h3>
            <Button size="sm" variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <p><strong>City:</strong> {selected.applicant_city || '—'}</p>
              <p><strong>Housing:</strong> {selected.housing_type} · {selected.living_situation || '—'}</p>
              <p><strong>Reason:</strong> {selected.reason_for_adopting || '—'}</p>
            </div>
            <div>
              <label className="dash-field-label">Shelter Review Notes</label>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="dash-textarea w-full" />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              isLoading={updateMutation.isPending}
              onClick={() => updateMutation.mutate({ id: selected.id, status: 'under_review', notes })}
            >
              Mark Under Review
            </Button>
            <Button
              size="sm"
              variant="outline"
              isLoading={updateMutation.isPending}
              onClick={() => updateMutation.mutate({ id: selected.id, status: 'visit_requested', notes })}
            >
              Request Visit
            </Button>
            <Button
              size="sm"
              variant="primary"
              isLoading={updateMutation.isPending}
              onClick={() => updateMutation.mutate({ id: selected.id, status: 'approved', notes })}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="primary"
              isLoading={updateMutation.isPending}
              onClick={() => updateMutation.mutate({ id: selected.id, status: 'completed', notes })}
            >
              Record Completed Adoption
            </Button>
            <Button
              size="sm"
              variant="danger"
              isLoading={updateMutation.isPending}
              onClick={() => updateMutation.mutate({ id: selected.id, status: 'rejected', notes })}
            >
              Reject
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

