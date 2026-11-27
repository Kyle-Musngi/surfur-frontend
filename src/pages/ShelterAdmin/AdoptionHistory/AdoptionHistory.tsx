import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { extractResults } from '../../../utils/apiHelpers';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import { formatDate } from '../../../utils/formatters';
import './AdoptionHistory.css';

export function AdoptionHistory() {
  const { user } = useAuth();
  const shelterSlug = user?.assigned_shelter?.slug || '';

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shelter-adoptions-mgmt', shelterSlug],
    queryFn: () => shelterAdminService.listMyAdoptions(shelterSlug),
    enabled: !!shelterSlug,
  });

  if (!shelterSlug) {
    return (
      <div className="dash-alert-banner dash-alert-banner--warning">
        <span>No shelter assigned to your account.</span>
      </div>
    );
  }

  const allApps = extractResults<any>(data);
  const history = allApps.filter((a) => ['completed', 'rejected', 'declined', 'withdrawn'].includes(a.status));

  return (
    <div className="dash-section">
      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : history.length === 0 ? (
        <EmptyState title="No adoption history yet" description="Completed, rejected, or withdrawn applications will appear here." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Ref #</th>
                <th>Applicant</th>
                <th>Pet</th>
                <th>Outcome</th>
                <th>Notes</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {history.map((app: any) => (
                <tr key={app.id}>
                  <td className="font-mono text-xs font-bold">{app.reference_number}</td>
                  <td>{app.applicant_name}</td>
                  <td className="font-bold">{app.pet_name}</td>
                  <td>
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="text-xs text-[var(--text-muted)] max-w-xs truncate">{app.shelter_notes || '—'}</td>
                  <td className="text-[11px] text-[var(--text-muted)]">{formatDate(app.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

