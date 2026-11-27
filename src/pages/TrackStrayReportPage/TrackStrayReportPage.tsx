import { SafeImage } from '../../components/SafeImage/SafeImage';
import './TrackStrayReportPage.css';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, Search, ShieldCheck } from 'lucide-react';
import { reportsApi } from '../../api/reports';
import { getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { resolveMediaUrl } from '../../utils/media';
import { formatDate } from '../../utils/formatters';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { BackButton } from '../../components/BackButton/BackButton';
import { Button } from '../../components/Button/Button';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';

export function TrackStrayReportPage() {
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useAuth();
  const [reportNumber, setReportNumber] = useState(searchParams.get('ref') || '');
  const [trackingToken, setTrackingToken] = useState(searchParams.get('token') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<any | null>(null);
  const [claimMsg, setClaimMsg] = useState<string | null>(null);

  const runTrack = async (ref: string, tok: string) => {
    if (!ref.trim() || !tok.trim()) return;
    setLoading(true);
    setError(null);
    setClaimMsg(null);
    try {
      const data = await reportsApi.trackGuest(ref.trim(), tok.trim());
      setReport(data);
    } catch (err) {
      setReport(null);
      setError(getApiErrorMessage(err, 'Unable to locate report with the provided reference and token.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const ref = searchParams.get('ref');
    const tok = searchParams.get('token');
    if (ref && tok) {
      runTrack(ref, tok);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runTrack(reportNumber, trackingToken);
  };

  const handleClaim = async () => {
    try {
      const res = await reportsApi.claimGuestReport(reportNumber.trim(), trackingToken.trim());
      setClaimMsg(res.detail || 'Report linked to your account.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FCE4EC] dark:bg-[#382338] text-[#F4435A] dark:text-[#F48FB1] text-xs font-bold">
          <ShieldCheck className="h-3.5 w-3.5" /> Secure Guest Report Tracking
        </div>
        <h1 className="text-3xl font-black text-[#352633] dark:text-[#FCE4EC]">Track a Stray Report</h1>
        <p className="text-xs text-[#786875] dark:text-[#C9B8C7]">
          Enter both your report reference number and the private tracking access token provided upon submission.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#2A1A2A] p-6 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] shadow-xs space-y-4 text-xs"
      >
        {error && <ErrorMessage message={error} />}
        {claimMsg && (
          <div className="p-3 rounded-2xl bg-[#D4FFC6] text-[#166534] font-bold">{claimMsg}</div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold mb-1">Report Reference Number *</label>
            <input
              type="text"
              required
              value={reportNumber}
              onChange={(e) => setReportNumber(e.target.value)}
              placeholder="SF-2026-123456"
              className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Tracking Access Token *</label>
            <input
              type="text"
              required
              value={trackingToken}
              onChange={(e) => setTrackingToken(e.target.value)}
              placeholder="Paste your private tracking token"
              className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
            />
          </div>
        </div>
        <div className="flex justify-between items-center pt-1">
          <BackButton label="Back to Report a Stray" to="/report" />
          <Button type="submit" size="sm" isLoading={loading}>
            <Search className="h-3.5 w-3.5 mr-1.5" /> Track Report
          </Button>
        </div>
      </form>

      {report && (
        <div className="bg-white dark:bg-[#2A1A2A] p-6 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
            <div>
              <span className="font-mono text-sm font-black text-[#F4435A]">{report.report_number}</span>
              <p className="text-[11px] text-[#786875] dark:text-[#C9B8C7]">
                Submitted {formatDate(report.created_at)} · Contact:{' '}
                {report.contact_verified ? 'Verified' : 'Pending Verification'}
              </p>
            </div>
            <StatusBadge status={report.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <p><strong>Species:</strong> <span className="capitalize">{report.animal_type}</span> ({report.estimated_animal_count || 1})</p>
              <p><strong>Location:</strong> {report.city_name || 'Cebu'}{report.barangay ? `, Brgy. ${report.barangay}` : ''}</p>
              <p><strong>Landmark:</strong> {report.location_description}</p>
              <p><strong>Assigned Shelter:</strong> {report.assigned_organization_name || 'Pending Assignment'}</p>
              {resolveMediaUrl(report.photo_url) && (
                <SafeImage
                  src={resolveMediaUrl(report.photo_url)!}
                  alt={report.report_number}
                  className="w-full max-w-[200px] rounded-xl border border-[var(--border-color)] object-cover mt-2"
                />
              )}
            </div>

            <div className="md:col-span-2 space-y-2">
              <h3 className="font-bold uppercase tracking-wider text-[11px] text-[#786875] flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Rescue Progress Timeline
              </h3>
              {(report.status_history || []).length === 0 ? (
                <p className="text-[#786875]">No status updates yet.</p>
              ) : (
                <div className="space-y-3 border-l-2 border-[var(--border-color)] pl-3">
                  {report.status_history.map((h: any) => (
                    <div key={h.id}>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={h.new_status} />
                        <span className="text-[11px] text-[#786875]">{formatDate(h.timestamp)}</span>
                      </div>
                      {h.public_note && <p className="mt-1">{h.public_note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {isAuthenticated && user?.role === 'adopter' && report.reporter_type === 'guest' && (
            <div className="pt-3 border-t border-[var(--border-color)] flex justify-end">
              <Button size="sm" variant="outline" onClick={handleClaim}>
                Link This Report to My Account
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

