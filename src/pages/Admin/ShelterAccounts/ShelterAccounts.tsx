import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { Button } from '../../../components/Button/Button';
import { BackButton } from '../../../components/BackButton/BackButton';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import './ShelterAccounts.css';

export function ShelterAccounts() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'assign' | 'create'>('create');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-shelter-accounts', id],
    queryFn: () => adminService.listShelterAdmins(id!),
    enabled: !!id,
  });

  const assignMutation = useMutation({
    mutationFn: (payload: Record<string, any>) => adminService.assignOrCreateShelterAdmin(id!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-shelter-accounts', id] });
      queryClient.invalidateQueries({ queryKey: ['admin-shelters'] });
      setEmail('');
      setFullName('');
      setPassword('');
      setFeedback({ type: 'success', text: 'Shelter administrator assigned successfully.' });
    },
    onError: (err) => setFeedback({ type: 'error', text: getApiErrorMessage(err) }),
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) => adminService.removeShelterAdmin(id!, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-shelter-accounts', id] });
      queryClient.invalidateQueries({ queryKey: ['admin-shelters'] });
      setFeedback({ type: 'success', text: 'Shelter administrator removed from this shelter.' });
    },
    onError: (err) => setFeedback({ type: 'error', text: getApiErrorMessage(err) }),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (mode === 'create') {
      assignMutation.mutate({ mode: 'create', email, full_name: fullName, password });
    } else {
      assignMutation.mutate({ mode: 'assign', email });
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError) {
    return <ErrorMessage message={getApiErrorMessage(error)} />;
  }

  const admins = data?.administrators || [];

  return (
    <div className="dash-section">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">Shelter Administrators — {data?.shelter_name}</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Create new shelter administrator accounts or assign existing users to manage this shelter.
          </p>
        </div>
        <BackButton label="Back to Shelters" to="/admin/shelters" />
      </div>

      {feedback && (
        <div className={`dash-alert-banner ${feedback.type === 'success' ? 'dash-alert-banner--success' : 'dash-alert-banner--danger'}`}>
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="dash-panel space-y-4">
        <div className="flex gap-2">
          <Button size="sm" variant={mode === 'create' ? 'primary' : 'outline'} onClick={() => setMode('create')}>
            Create New Account
          </Button>
          <Button size="sm" variant={mode === 'assign' ? 'primary' : 'outline'} onClick={() => setMode('assign')}>
            Assign Existing User
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="dash-form-grid">
          <div>
            <label className="dash-field-label">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="shelter.owner@example.com"
              className="dash-input w-full"
            />
          </div>
          {mode === 'create' && (
            <>
              <div>
                <label className="dash-field-label">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="dash-input w-full"
                />
              </div>
              <div>
                <label className="dash-field-label">Initial Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="dash-input w-full"
                />
              </div>
            </>
          )}
          <div className="flex items-end">
            <Button type="submit" size="sm" isLoading={assignMutation.isPending}>
              {mode === 'create' ? 'Create & Assign Shelter Admin' : 'Assign Existing User'}
            </Button>
          </div>
        </form>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {admins.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center text-[var(--text-muted)] py-6">
                  No shelter administrators assigned yet.
                </td>
              </tr>
            ) : (
              admins.map((u: any) => (
                <tr key={u.id}>
                  <td className="font-bold">{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>
                    <StatusBadge status={u.is_active ? 'active' : 'inactive'} />
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant="danger"
                      isLoading={removeMutation.isPending}
                      onClick={() => removeMutation.mutate(u.id)}
                    >
                      Remove Assignment
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

