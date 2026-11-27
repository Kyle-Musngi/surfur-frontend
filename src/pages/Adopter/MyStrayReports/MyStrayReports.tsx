import { SafeImage } from '../../../components/SafeImage/SafeImage';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, AlertTriangle, X, Clock } from 'lucide-react';
import { reportsApi } from '../../../api/reports';
import { getApiErrorMessage } from '../../../api/client';
import { extractResults } from '../../../utils/apiHelpers';
import { resolveMediaUrl } from '../../../utils/media';
import { formatDate } from '../../../utils/formatters';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import './MyStrayReports.css';

export function MyStrayReportsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['my-stray-reports'],
    queryFn: () => reportsApi.getMyReports(),
  });

  const reports = extractResults<any>(data);
  const filtered = reports.filter((r) => {
    if (statusFilter && r.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const hay = `${r.report_number} ${r.animal_type} ${r.animal_description} ${r.location_description} ${r.city_name || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#352633] dark:text-[#FCE4EC]">My Stray Reports</h1>
          <p className="text-xs text-[#786875] dark:text-[#C9B8C7] mt-1">
            Track rescue coordination progress and updates for stray animals you have reported.
          </p>
        </div>
        <Link to="/report">
          <Button size="sm" variant="primary">
            <AlertTriangle className="h-4 w-4 mr-1.5" /> Report a Stray
          </Button>
        </Link>
      </div>

      <div className="dash-toolbar">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference #, location, description..."
            className="dash-input dash-input--with-icon w-full"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="dash-select">
          <option value="">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="assigned">Assigned to Rescue Team / Shelter</option>
          <option value="rescue_in_progress">Rescue in Progress</option>
          <option value="rescued">Successfully Rescued</option>
          <option value="resolved">Resolved</option>
          <option value="unable_to_locate">Unable to Locate</option>
          <option value="rejected">Rejected / Invalid</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No stray reports found"
          description="When you submit a stray animal report, you can track its rescue progress and timeline here."
        />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Reference #</th>
                <th>Animal & Location</th>
                <th>Status</th>
                <th>Assigned Organization</th>
                <th>Submitted</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r: any) => {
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
                    <td className="font-mono font-bold text-xs">{r.report_number}</td>
                    <td>
                      <div className="font-bold capitalize">{r.animal_type}</div>
                      <div className="text-[11px] text-[var(--text-muted)] max-w-xs truncate">
                        {r.city_name ? `${r.city_name} · ` : ''}
                        {r.location_description}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="text-xs">{r.assigned_organization_name || 'Pending Assignment'}</td>
                    <td className="text-[11px] text-[var(--text-muted)]">{formatDate(r.created_at)}</td>
                    <td>
                      <Button size="sm" variant="outline" onClick={() => setSelected(r)}>
                        Timeline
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
            <div>
              <h2 className="dash-panel__title">
                Report {selected.report_number} — Progress Timeline
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {selected.animal_description}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-2">
              <p><strong>Current Status:</strong> <StatusBadge status={selected.status} /></p>
              <p><strong>Assigned Shelter:</strong> {selected.assigned_organization_name || 'Not yet assigned'}</p>
              <p><strong>Location:</strong> {selected.city_name ? `${selected.city_name} — ` : ''}{selected.location_description}</p>
              {selected.rescued_at && <p><strong>Rescued At:</strong> {formatDate(selected.rescued_at)}</p>}
              {selected.resolved_at && <p><strong>Resolved At:</strong> {formatDate(selected.resolved_at)}</p>}
              {resolveMediaUrl(selected.photo_url || selected.image_urls?.[0]) && (
                <SafeImage
                  src={resolveMediaUrl(selected.photo_url || selected.image_urls?.[0])!}
                  alt={selected.report_number}
                  className="w-full max-w-[220px] rounded-xl border border-[var(--border-color)] object-cover cursor-pointer mt-2"
                  onClick={() => setLightboxUrl(resolveMediaUrl(selected.photo_url || selected.image_urls?.[0]))}
                />
              )}
            </div>

            <div className="md:col-span-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Status History
              </h3>
              {(selected.status_history || []).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No status updates recorded yet.</p>
              ) : (
                <div className="stray-timeline">
                  {selected.status_history.map((item: any) => (
                    <div key={item.id} className="stray-timeline__item text-xs">
                      <span className="stray-timeline__dot" />
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.new_status} />
                        {item.assigned_organization_name && (
                          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                            · {item.assigned_organization_name}
                          </span>
                        )}
                        <span className="text-[11px] text-[var(--text-muted)] ml-auto">
                          {formatDate(item.timestamp)}
                        </span>
                      </div>
                      {item.public_note && (
                        <p className="mt-1 text-[var(--text-main)]">{item.public_note}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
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

