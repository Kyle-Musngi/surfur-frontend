import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, Eye } from 'lucide-react';
import { notificationsApi } from '../../api/notifications';
import { getApiErrorMessage } from '../../api/client';
import './Complaints.css';

export function AdministrativeAlerts({ resource }: { resource?: string }) {
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const query = useQuery({ queryKey: ['administrative-alerts', resource, page], queryFn: () => notificationsApi.list({ resource, page }), refetchInterval: 15000 });
  return <details className="complaint-card administrative-alerts">
    <summary><Bell size={16} />Administrative alerts & history</summary>
    <p>Unread alerts are marked individually. Pending report counts are shown separately.</p>
    {(query.error || error) && <p role="alert">{error || getApiErrorMessage(query.error)}</p>}
    {query.isLoading && <p role="status">Loading alerts…</p>}
    {query.data?.results.map(n => {
      const routes: Record<string, string> = {
        complaint: `/admin/shelter-reports/${n.related_resource_id}`,
        user_complaint: `/admin/user-reports/${n.related_resource_id}`,
        conversation: `/admin/messages?conv=${encodeURIComponent(n.related_resource_id)}`,
        stray_report: '/admin/stray-reports', shelter: '/admin/shelters', inquiry: '/admin/adoptions',
      };
      return <article key={n.id} className="administrative-alert"><div><strong>{n.title}</strong>{!n.is_read && <span className="complaint-badge">Unread</span>}<p>{n.message}</p><small>{new Date(n.created_at).toLocaleString()}</small></div>
        <div className="complaint-actions"><Link to={routes[n.related_resource_type] || '/admin/audit-logs'}><Eye size={16} />View Details</Link>
          {!n.is_read && <button type="button" onClick={async () => { try { await notificationsApi.markRead(n.id); await query.refetch(); } catch(e) { setError(getApiErrorMessage(e)); } }}>Mark read</button>}</div></article>;
    })}
    {query.data && !query.data.count && <p>No administrative alerts.</p>}
    <div className="complaint-actions"><button type="button" disabled={!query.data?.previous} onClick={() => setPage(page - 1)}>Previous alerts</button><span>Page {page}</span><button type="button" disabled={!query.data?.next} onClick={() => setPage(page + 1)}>Next alerts</button></div>
  </details>;
}
