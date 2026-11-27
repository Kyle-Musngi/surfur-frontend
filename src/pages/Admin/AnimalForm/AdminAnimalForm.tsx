import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import {
  AnimalImageUpload,
  type ExistingPetImage,
  type NewPetFile,
} from '../../../components/AnimalImageUpload/AnimalImageUpload';
import { BackButton } from '../../../components/BackButton/BackButton';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './AdminAnimalForm.css';

interface AdminAnimalFormProps {
  mode: 'create' | 'edit';
}

export function AdminAnimalForm({ mode }: AdminAnimalFormProps) {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: sheltersData, isLoading: loadingShelters } = useQuery({
    queryKey: ['admin-eligible-shelters'],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
  });

  const { data: existing, isLoading } = useQuery({
    queryKey: ['admin-animal-edit', id],
    queryFn: () => adminService.getAnimal(id!),
    enabled: mode === 'edit' && !!id,
  });

  const [shelterId, setShelterId] = useState(
    mode === 'create' ? searchParams.get('shelter') || '' : ''
  );
  const [shelterSearch, setShelterSearch] = useState('');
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
    if (mode === 'create') {
      const rawPrefill = searchParams.get('prefill');
      if (rawPrefill) {
        try {
          const p = JSON.parse(rawPrefill);
          setForm((prev) => ({
            ...prev,
            name: p.name || prev.name,
            species: p.species || prev.species,
            breed: p.breed || prev.breed,
            age_category: p.age_category || prev.age_category,
            sex: p.sex || prev.sex,
            size: p.size || prev.size,
            color: p.color || prev.color,
            description: p.description || prev.description,
            personality: p.personality || prev.personality,
            health_notes: [p.health_notes, p.special_care].filter(Boolean).join('\n') || prev.health_notes,
            is_vaccinated: p.vaccination_status === 'vaccinated',
            has_special_needs: !!p.special_care,
          }));
        } catch {
          // ignore malformed prefill
        }
      }
    }
  }, [mode, searchParams]);

  useEffect(() => {
    if (existing) {
      setShelterId(existing.shelter_id || '');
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

  const allShelters = sheltersData?.results || [];
  const eligibleShelters = allShelters.filter(
    (s: any) => !s.is_archived && s.is_active && s.verification_status !== 'suspended'
  );
  const filteredShelters = eligibleShelters.filter((s: any) => {
    if (!shelterSearch.trim()) return true;
    const q = shelterSearch.toLowerCase();
    return `${s.name} ${s.city_detail?.name || ''} ${s.verification_status}`.toLowerCase().includes(q);
  });

  if (loadingShelters || (mode === 'edit' && isLoading)) {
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

    if (!shelterId) {
      setError('Please select an Assigned Shelter for this animal.');
      return;
    }

    const remainingExisting = existingImages.filter((img) => !removedIds.includes(img.id)).length;
    if (form.is_published && remainingExisting + newFiles.length === 0 && !form.image_url.trim()) {
      setError('Please upload at least one primary photograph to publish this animal listing, or uncheck Published to save as a draft.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('shelter', shelterId);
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
        await adminService.updateAnimal(id, fd);
      } else {
        await adminService.createAnimal(fd);
      }
      newFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl));
      queryClient.invalidateQueries({ queryKey: ['admin-animals-mgmt'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      navigate('/admin/animals');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="dash-section animal-form">
      <div>
        <BackButton label="Back to Animals Management" to="/admin/animals" />
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="dash-panel space-y-4">
        <h2 className="dash-panel__title">
          {mode === 'create' ? 'Add New Animal Listing' : 'Edit Animal Listing & Photographs'}
        </h2>

        <section className="animal-form-section space-y-2" aria-label="Assigned Shelter">
          <label className="dash-field-label">Assigned Shelter *</label>
          <input
            type="text"
            value={shelterSearch}
            onChange={(e) => setShelterSearch(e.target.value)}
            placeholder="Filter shelters by name or municipality..."
            className="dash-input w-full text-xs"
          />
          <select
            required
            value={shelterId}
            onChange={(e) => setShelterId(e.target.value)}
            className="dash-select w-full"
          >
            <option value="">Select an eligible shelter...</option>
            {filteredShelters.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.city_detail?.name || 'Cebu'} ({s.verification_status}{s.is_public ? '' : ', Unpublished'})
              </option>
            ))}
          </select>
          <p className="text-[11px] text-[var(--text-muted)]">
            Only active, non-suspended shelters are eligible. Animals in unpublished shelters remain unpublished until the shelter is published.
          </p>
        </section>

        <section className="animal-form-section" aria-labelledby="animal-basic-title">
        <h3 id="animal-basic-title" className="dash-panel__title">Basic Animal Information</h3>
        <div className="animal-form-basic">
          <div>
            <label className="dash-field-label">Animal Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Species *</label>
            <select value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })} className="dash-select w-full">
              <option value="dog">Dog</option>
              <option value="cat">Cat</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Breed</label>
            <input type="text" value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} className="dash-input w-full" placeholder="e.g. Aspin, Puspin" />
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
              <option value="puppy_kitten">Puppy / Kitten</option>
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
              <option value="extra_large">Extra Large</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Color / Markings</label>
            <input type="text" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="dash-input w-full" />
          </div>
          <div>
            <label className="dash-field-label">Adoption Availability</label>
            <select
              value={form.adoption_status}
              onChange={(e) => setForm({ ...form, adoption_status: e.target.value })}
              className="dash-select w-full"
              disabled={mode === 'edit' && form.adoption_status === 'adopted'}
            >
              <option value="available">Available</option>
              <option value="pending">Pending</option>
              <option value="hold">On Hold</option>
              <option value="unavailable">Unavailable</option>
              {mode === 'edit' && form.adoption_status === 'adopted' && <option value="adopted">Adopted</option>}
            </select>
          </div>
        </div>

        </section>

        <section className="animal-form-section" aria-labelledby="animal-photos-title">
        <h3 id="animal-photos-title" className="dash-panel__title">Animal Photographs</h3>
        <AnimalImageUpload
          existingImages={existingImages}
          newFiles={newFiles}
          removedExistingIds={removedIds}
          primarySelection={primarySel}
          onAddFiles={(files) => setNewFiles((prev) => [...prev, ...files])}
          onRemoveNewFile={(idx) => {
            setNewFiles((prev) => {
              const target = prev[idx];
              if (target) URL.revokeObjectURL(target.previewUrl);
              return prev.filter((_, i) => i !== idx);
            });
          }}
          onToggleRemoveExisting={(imgId) =>
            setRemovedIds((prev) => (prev.includes(imgId) ? prev.filter((x) => x !== imgId) : [...prev, imgId]))
          }
          onSelectPrimary={setPrimarySel}
          onError={(msg) => setError(msg)}
        />

        </section>

        <section className="animal-form-section" aria-labelledby="animal-description-title">
        <h3 id="animal-description-title" className="dash-panel__title">Description and Personality</h3>
        <div className="animal-form-long-text">
        <div>
          <label className="dash-field-label">Description *</label>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="dash-textarea w-full"
          />
        </div>

        <div>
          <label className="dash-field-label">Personality & Temperament</label>
          <textarea rows={4} value={form.personality} onChange={(e) => setForm({ ...form, personality: e.target.value })} className="dash-textarea w-full" />
        </div>
        </div>
        </section>

        <section className="animal-form-section" aria-labelledby="animal-health-title">
        <h3 id="animal-health-title" className="dash-panel__title">Health and Medical Information</h3>
        <div>
          <label className="dash-field-label">Health & Special Care Notes</label>
          <textarea rows={2} value={form.health_notes} onChange={(e) => setForm({ ...form, health_notes: e.target.value })} className="dash-textarea w-full" />
        </div>

        <div className="animal-form-health text-xs">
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
            <input type="checkbox" checked={form.has_special_needs} onChange={(e) => setForm({ ...form, has_special_needs: e.target.checked })} />
            Special Needs
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-bold">
            <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />
            Published on Public Site
          </label>
        </div>

        </section>

        <div className="animal-form-actions">
          <Button type="button" variant="outline" onClick={() => navigate('/admin/animals')}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={submitting}>
            {mode === 'create' ? 'Save Animal' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </form>
  );
}
