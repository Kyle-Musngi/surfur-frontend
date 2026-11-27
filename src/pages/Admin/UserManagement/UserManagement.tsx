import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import { formatDate } from '../../../utils/formatters';
import './UserManagement.css';

export function UserManagement() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-users', search, roleFilter, activeFilter, page],
    queryFn: () =>
      adminService.listUsers({
        search: search || undefined,
        role: roleFilter || undefined,
        is_active: activeFilter || undefined,
        page,
      }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      adminService.updateUser(userId, { is_active: isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setFeedback({ type: 'success', text: 'User account status updated.' });
    },
    onError: (err) => setFeedback({ type: 'error', text: getApiErrorMessage(err) }),
  });

  const resetMutation = useMutation({
    mutationFn: (userId: string) => adminService.resetUserPassword(userId),
    onSuccess: (res) => setFeedback({ type: 'success', text: res.detail || 'Password reset initiated.' }),
    onError: (err) => setFeedback({ type: 'error', text: getApiErrorMessage(err) }),
  });

  const users = data?.results || [];
  const totalCount = data?.count || 0;

  return (
    <div className="dash-section">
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
            placeholder="Search name or email..."
            className="dash-input dash-input--with-icon w-full"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Roles</option>
          <option value="adopter">Adopter</option>
          <option value="shelter_admin">Shelter Admin</option>
          <option value="platform_admin">Platform Admin</option>
        </select>
        <select
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Statuses</option>
          <option value="true">Active</option>
          <option value="false">Deactivated</option>
        </select>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try adjusting your search or role filters." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Assigned Shelter</th>
                <th>Status</th>
                <th>Registered</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u: any) => (
                <tr key={u.id}>
                  <td className="font-bold">{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>
                    <StatusBadge status="info" label={u.role} />
                  </td>
                  <td>{u.assigned_shelter?.name || '—'}</td>
                  <td>
                    <StatusBadge status={u.is_active ? 'active' : 'inactive'} />
                  </td>
                  <td className="text-[11px] text-[var(--text-muted)]">{formatDate(u.created_at)}</td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant={u.is_active ? 'danger' : 'primary'}
                        onClick={() => toggleMutation.mutate({ userId: u.id, isActive: !u.is_active })}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => resetMutation.mutate(u.id)}>
                        Reset Password
                      </Button>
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
            Page {page} ({totalCount} users)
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

