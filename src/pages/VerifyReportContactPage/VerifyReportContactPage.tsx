import './VerifyReportContactPage.css';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { reportsApi } from '../../api/reports';
import { getApiErrorMessage } from '../../api/client';
import { Button } from '../../components/Button/Button';
import { Spinner } from '../../components/Spinner/Spinner';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';

export function VerifyReportContactPage() {
  const [searchParams] = useSearchParams();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ref = searchParams.get('ref') || '';
    const token = searchParams.get('token') || '';
    if (!ref || !token) {
      setError('Missing report reference or verification token.');
      setLoading(false);
      return;
    }
    reportsApi
      .verifyGuestContact(ref, token)
      .then((res) => setStatusMsg(res.detail || 'Contact email verified successfully.'))
      .catch((err) => setError(getApiErrorMessage(err, 'Verification link is invalid or expired.')))
      .finally(() => setLoading(false));
  }, [searchParams]);

  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="bg-white dark:bg-[#2A1A2A] p-8 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] space-y-4">
        {loading ? (
          <Spinner size="lg" />
        ) : error ? (
          <ErrorMessage message={error} />
        ) : (
          <>
            <CheckCircle2 className="h-12 w-12 text-[#166534] mx-auto" />
            <h1 className="text-xl font-black text-[#352633] dark:text-[#FCE4EC]">Contact Verified</h1>
            <p className="text-xs text-[#786875] dark:text-[#C9B8C7]">{statusMsg}</p>
          </>
        )}
        <div className="pt-2 flex justify-center gap-3">
          <Link to="/report/track">
            <Button size="sm" variant="primary">Track a Report</Button>
          </Link>
          <Link to="/">
            <Button size="sm" variant="outline">Return Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

