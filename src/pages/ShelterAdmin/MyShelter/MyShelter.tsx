import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './MyShelter.css';

export function MyShelter() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['my-shelter'],
    queryFn: () => shelterAdminService.getMyShelter(),
  });

  const [form, setForm] = useState({
    description: '',
    mission: '',
    phone_number: '',
    email: '',
    website: '',
    facebook_url: '',
    instagram_url: '',
    profile_image: '',
    cover_image: '',
    adoption_requirements: '',
    animal_types: 'both',
  });
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  useEffect(() => {
    if (data?.shelter) {
      const s = data.shelter;
      setForm({
        description: s.description || '',
        mission: s.mission || '',
        phone_number: s.phone_number || '',
        email: s.email || '',
        website: s.website || '',
        facebook_url: s.facebook_url || '',
        instagram_url: s.instagram_url || '',
        profile_image: s.profile_image || '',
        cover_image: s.cover_image || '',
        adoption_requirements: s.adoption_requirements || '',
        animal_types: s.animal_types || 'both',
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, any>) => shelterAdminService.updateMyShelter(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-shelter'] });
      setSaveErr(null);
      setSavedMsg('Shelter profile updated successfully.');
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

  if (!data?.has_shelter || !data?.shelter) {
    return (
      <div className="dash-alert-banner dash-alert-banner--warning">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        <span>No active shelter is assigned to your account. Please contact the SurFur Platform Administrator.</span>
      </div>
    );
  }

  const shelter = data.shelter;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  return (
    <form onSubmit={handleSubmit} className="dash-section">
      {savedMsg && <div className="dash-alert-banner dash-alert-banner--success">{savedMsg}</div>}
      {saveErr && <ErrorMessage message={saveErr} />}

      <div className="dash-panel space-y-3">
        <h2 className="dash-panel__title">Platform-Controlled Registration & Status (Read-Only)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[var(--text-muted)] block">Shelter Name</span>
            <span className="font-bold">{shelter.name}</span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Verification Status</span>
            <StatusBadge status={data.verification_status} />
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Publication Status</span>
            <StatusBadge status={data.is_public ? 'public' : 'draft'} label={data.is_public ? 'Published' : 'Unpublished'} />
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Account Status</span>
            <StatusBadge status={data.is_active ? 'active' : 'inactive'} />
          </div>
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">
          Location: {shelter.address} ({shelter.city_detail?.name || 'Cebu'}). Verification, publication, and registration details are managed by the SurFur Platform Administrator.
        </p>
      </div>

      <div className="dash-panel space-y-4">
        <h2 className="dash-panel__title">Editable Shelter Profile & Contact Information</h2>
        <div className="dash-form-grid">
          <div>
            <label className="dash-field-label">Phone Number</label>
            <input type="text" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Email Address</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Website</label>
            <input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Facebook Page URL</label>
            <input type="url" value={form.facebook_url} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Profile Logo URL</label>
            <input type="url" value={form.profile_image} onChange={(e) => setForm({ ...form, profile_image: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Cover Image URL</label>
            <input type="url" value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Supported Animal Types</label>
            <select value={form.animal_types} onChange={(e) => setForm({ ...form, animal_types: e.target.value })} className="dash-select w-full">
              <option value="both">Dogs and Cats</option>
              <option value="dogs">Dogs Only</option>
              <option value="cats">Cats Only</option>
              <option value="other">Other Animals</option>
            </select>
          </div>
        </div>

        <div>
          <label className="dash-field-label">Shelter Description</label>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="dash-textarea w-full" />
        </div>
        <div>
          <label className="dash-field-label">Mission</label>
          <textarea rows={2} value={form.mission} onChange={(e) => setForm({ ...form, mission: e.target.value })} className="dash-textarea w-full" />
        </div>
        <div>
          <label className="dash-field-label">Adoption Requirements</label>
          <textarea rows={3} value={form.adoption_requirements} onChange={(e) => setForm({ ...form, adoption_requirements: e.target.value })} className="dash-textarea w-full" />
        </div>

        <div className="flex justify-end">
          <Button type="submit" isLoading={mutation.isPending}>
            Save Shelter Profile
          </Button>
        </div>
      </div>
    </form>
  );
}

