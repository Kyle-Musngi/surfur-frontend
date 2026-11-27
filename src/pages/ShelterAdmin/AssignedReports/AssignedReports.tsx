import { SafeImage } from '../../../components/SafeImage/SafeImage';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { extractResults } from '../../../utils/apiHelpers';
import { resolveMediaUrl } from '../../../utils/media';
import { formatDate } from '../../../utils/formatters';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import './AssignedReports.css';

export function AssignedReports() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState('rescue_in_progress');
  const [publicNote, setPublicNote] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shelter-assigned-stray-reports'],
    queryFn: () => shelterAdminService.listAssignedStrayReports(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, public_note }: { id: string; status: string; public_note?: string }) =>
      shelterAdminService.updateAssignedStrayReport(id, { status, public_note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shelter-assigned-stray-reports'] });
      setSelected(null);
      setPublicNote('');
      setFeedback({ type: 'success', text: 'Rescue progress updated and reporter notified.' });
    },
    onError: (err) => setFeedback({ type: 'error', text: getApiErrorMessage(err) }),
  });

  const reports = extractResults<any>(data);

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
      ) : reports.length === 0 ? (
        <EmptyState
          title="No assigned stray reports"
          description="Stray reports coordinated and assigned to your shelter by the Platform Administrator will appear here."
        />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Report #</th>
                <th>Animal & Urgency</th>
                <th>Location</th>
                <th>Status</th>
                <th>Reported</th>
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
                        />
                      ) : (
                        <div className="stray-thumb-placeholder">No Photo</div>
                      )}
                    </td>
                    <td className="font-mono font-bold text-xs">{r.report_number}</td>
                    <td>
                      <div className="font-bold capitalize">{r.animal_type}</div>
                      <StatusBadge status={r.urgency === 'critical' || r.urgency === 'high' ? 'rejected' : 'pending'} label={r.urgency} />
                    </td>
                    <td>
                      <div>{r.city_name || 'Cebu'}</div>
                      <div className="text-[11px] text-[var(--text-muted)] max-w-xs truncate">{r.location_description}</div>
                    </td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="text-[11px] text-[var(--text-muted)]">{formatDate(r.created_at)}</td>
                    <td>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelected(r);
                          setNewStatus(
                            ['rescue_in_progress', 'rescued', 'unable_to_locate', 'resolved'].includes(r.status)
                              ? r.status
                              : 'rescue_in_progress'
                          );
                          setPublicNote('');
                        }}
                      >
                        Update Rescue
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="dash-panel space-y-4">
          <div className="dash-panel__header">
            <h3 className="dash-panel__title">Update Rescue Progress — {selected.report_number}</h3>
            <Button size="sm" variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            <strong>Description:</strong> {selected.animal_description}
          </p>
          <div className="dash-form-grid">
            <div>
              <label className="dash-field-label">Rescue Status</label>
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="dash-select w-full">
                <option value="rescue_in_progress">Rescue in Progress</option>
                <option value="rescued">Successfully Rescued</option>
                <option value="unable_to_locate">Unable to Locate</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <div>
              <label className="dash-field-label">Public Rescue Update Note (Visible to reporter)</label>
              <input
                type="text"
                value={publicNote}
                onChange={(e) => setPublicNote(e.target.value)}
                placeholder="e.g. Animal safely rescued and brought to shelter clinic."
                className="dash-input w-full"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              size="sm"
              isLoading={updateMutation.isPending}
              onClick={() => updateMutation.mutate({ id: selected.id, status: newStatus, public_note: publicNote })}
            >
              Save Rescue Update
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

