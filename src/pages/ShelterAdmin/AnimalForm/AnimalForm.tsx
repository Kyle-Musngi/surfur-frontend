import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../contexts/AuthContext';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import {
  AnimalImageUpload,
  type ExistingPetImage,
  type NewPetFile,
} from '../../../components/AnimalImageUpload/AnimalImageUpload';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './AnimalForm.css';

interface AnimalFormProps {
  mode: 'create' | 'edit';
}

export function AnimalForm({ mode }: AnimalFormProps) {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const shelterSlug = user?.assigned_shelter?.slug || '';
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: existing, isLoading } = useQuery({
    queryKey: ['shelter-animal-edit', id],
    queryFn: () => shelterAdminService.getAnimal(id!),
    enabled: mode === 'edit' && !!id,
  });

  const [form, setForm] = useState({
    name: '',
    species: 'dog',
    breed: '',
    sex: 'unknown',
    size: 'medium',
    color: '',
    age_category: 'young',
    description: '',
    personality: '',
    rescue_story: '',
    is_vaccinated: false,
    is_dewormed: false,
    is_sterilized: false,
    has_special_needs: false,
    health_notes: '',
    adoption_status: 'available',
    is_published: true,
    image_url: '',
  });
  const [existingImages, setExistingImages] = useState<ExistingPetImage[]>([]);
  const [newFiles, setNewFiles] = useState<NewPetFile[]>([]);
  const [removedIds, setRemovedIds] = useState<number[]>([]);
  const [primarySel, setPrimarySel] = useState<{ type: 'existing'; id: number } | { type: 'new'; index: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setForm({
        name: existing.name || '',
        species: existing.species || 'dog',
        breed: existing.breed || '',
        sex: existing.sex || 'unknown',
        size: existing.size || 'medium',
        color: existing.color || '',
        age_category: existing.age_category || 'young',
        description: existing.description || '',
        personality: existing.personality || '',
        rescue_story: existing.rescue_story || '',
        is_vaccinated: !!existing.is_vaccinated,
        is_dewormed: !!existing.is_dewormed,
        is_sterilized: !!existing.is_sterilized,
        has_special_needs: !!existing.has_special_needs,
        health_notes: existing.health_notes || '',
        adoption_status: existing.adoption_status || 'available',
        is_published: existing.is_published !== false,
        image_url: '',
      });
      setExistingImages(Array.isArray(existing.images) ? existing.images : []);
    }
  }, [existing]);

  if (!shelterSlug) {
    return (
      <div className="dash-alert-banner dash-alert-banner--warning">
        <span>No shelter assigned to your account. Contact the SurFur Platform Administrator.</span>
      </div>
    );
  }

  if (mode === 'edit' && isLoading) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const remainingExisting = existingImages.filter((img) => !removedIds.includes(img.id)).length;
    if (form.is_published && remainingExisting + newFiles.length === 0 && !form.image_url.trim()) {
      setError('Please upload at least one primary photograph to publish this animal listing, or uncheck Published to save as a draft.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'image_url' && !v) return;
        fd.append(k, String(v));
      });
      newFiles.forEach((item) => {
        fd.append('uploaded_images', item.file);
      });
      if (removedIds.length > 0) {
        fd.append('remove_image_ids', JSON.stringify(removedIds));
      }
      if (primarySel?.type === 'existing') {
        fd.append('primary_image_id', String(primarySel.id));
      } else if (primarySel?.type === 'new') {
        fd.append('primary_image_index', String(primarySel.index));
      }

      if (mode === 'edit' && id) {
        await shelterAdminService.updateAnimal(id, fd);
      } else {
        await shelterAdminService.createAnimal(shelterSlug, fd);
      }
      newFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl));
      queryClient.invalidateQueries({ queryKey: ['shelter-animals-mgmt', shelterSlug] });
      queryClient.invalidateQueries({ queryKey: ['my-shelter-stats'] });
      queryClient.invalidateQueries({ queryKey: ['pets'] });
      if (id) queryClient.invalidateQueries({ queryKey: ['pet', id] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['admin-animals-monitoring'] });
      navigate('/shelter/animals');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="dash-section">
      {error && <ErrorMessage message={error} />}

      <div className="dash-panel space-y-4">
        <h2 className="dash-panel__title">{mode === 'edit' ? 'Edit Animal Listing' : 'Add New Animal'}</h2>
        <div className="dash-form-grid">
          <div>
            <label className="dash-field-label">Name *</label>
            <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Species *</label>
            <select value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })} className="dash-select w-full">
              <option value="dog">Dog (Aspin / Mixed / Breed)</option>
              <option value="cat">Cat (Puspin / Mixed / Breed)</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Breed</label>
            <input type="text" value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Sex</label>
            <select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })} className="dash-select w-full">
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="unknown">Unknown</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Age Category</label>
            <select value={form.age_category} onChange={(e) => setForm({ ...form, age_category: e.target.value })} className="dash-select w-full">
              <option value="baby">Baby / Puppy / Kitten</option>
              <option value="young">Young</option>
              <option value="adult">Adult</option>
              <option value="senior">Senior</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Size</label>
            <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="dash-select w-full">
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Adoption Status</label>
            <select value={form.adoption_status} onChange={(e) => setForm({ ...form, adoption_status: e.target.value })} className="dash-select w-full">
              <option value="available">Available</option>
              <option value="pending">Adoption Pending</option>
              <option value="hold">On Hold</option>
              <option value="adopted">Adopted</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Or External Photo URL (Optional)</label>
            <input type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." className="dash-input w-full" />
          </div>
        </div>

        <AnimalImageUpload
          existingImages={existingImages}
          newFiles={newFiles}
          removedExistingIds={removedIds}
          primarySelection={primarySel}
          onAddFiles={(added) => setNewFiles((prev) => [...prev, ...added])}
          onRemoveNewFile={(idx) => {
            setNewFiles((prev) => {
              const target = prev[idx];
              if (target) URL.revokeObjectURL(target.previewUrl);
              return prev.filter((_, i) => i !== idx);
            });
          }}
          onToggleRemoveExisting={(imgId) => setRemovedIds((prev) => [...prev, imgId])}
          onSelectPrimary={setPrimarySel}
          onError={(msg) => setError(msg || null)}
        />

        <div className="flex flex-wrap gap-6 text-xs font-bold pt-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_vaccinated} onChange={(e) => setForm({ ...form, is_vaccinated: e.target.checked })} />
            Vaccinated
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_dewormed} onChange={(e) => setForm({ ...form, is_dewormed: e.target.checked })} />
            Dewormed
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_sterilized} onChange={(e) => setForm({ ...form, is_sterilized: e.target.checked })} />
            Spayed / Neutered
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />
            Published
          </label>
        </div>

        <div>
          <label className="dash-field-label">Description</label>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="dash-textarea w-full" />
        </div>
        <div>
          <label className="dash-field-label">Health & Vaccination Notes</label>
          <textarea rows={2} value={form.health_notes} onChange={(e) => setForm({ ...form, health_notes: e.target.value })} className="dash-textarea w-full" />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => navigate('/shelter/animals')}>
            Cancel
          </Button>
          <Button type="submit" isLoading={submitting}>
            {mode === 'edit' ? 'Save Animal Changes' : 'Create Animal Listing'}
          </Button>
        </div>
      </div>
    </form>
  );
}
