import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './PlatformSettings.css';

export function PlatformSettings() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-platform-settings'],
    queryFn: () => adminService.getSettings(),
  });

  const [form, setForm] = useState({
    contact_email: '',
    contact_phone: '',
    support_desk_name: '',
    shelter_onboarding_message: '',
    allow_public_stray_reports: true,
  });
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setForm({
        contact_email: data.contact_email || '',
        contact_phone: data.contact_phone || '',
        support_desk_name: data.support_desk_name || '',
        shelter_onboarding_message: data.shelter_onboarding_message || '',
        allow_public_stray_reports: data.allow_public_stray_reports !== false,
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, any>) => adminService.updateSettings(payload),
    onSuccess: () => {
      setSaveErr(null);
      setSavedMsg('Platform settings saved successfully.');
    },
    onError: (err) => {
      setSavedMsg(null);
      setSaveErr(getApiErrorMessage(err));
    },
  });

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  return (
    <form onSubmit={handleSubmit} className="dash-section">
      {savedMsg && <div className="dash-alert-banner dash-alert-banner--success">{savedMsg}</div>}
      {saveErr && <ErrorMessage message={saveErr} />}

      <div className="dash-panel space-y-4">
        <h2 className="dash-panel__title">Platform Contact & Onboarding Configuration</h2>
        <div className="dash-form-grid">
          <div>
            <label className="dash-field-label">Administrator Contact Email</label>
            <input
              type="email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Contact Phone</label>
            <input
              type="text"
              value={form.contact_phone}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Support Desk Label</label>
            <input
              type="text"
              value={form.support_desk_name}
              onChange={(e) => setForm({ ...form, support_desk_name: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div className="flex items-center pt-6 text-xs font-bold">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allow_public_stray_reports}
                onChange={(e) => setForm({ ...form, allow_public_stray_reports: e.target.checked })}
              />
              Allow Public Stray Reports
            </label>
          </div>
        </div>

        <div>
          <label className="dash-field-label">Shelter Onboarding Contact Message</label>
          <textarea
            rows={3}
            value={form.shelter_onboarding_message}
            onChange={(e) => setForm({ ...form, shelter_onboarding_message: e.target.value })}
            className="dash-textarea w-full"
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" isLoading={mutation.isPending}>
            Save Platform Settings
          </Button>
        </div>
      </div>
    </form>
  );
}

