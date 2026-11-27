import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { coreApi } from '../../../api/core';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { extractResults } from '../../../utils/apiHelpers';
import { Button } from '../../../components/Button/Button';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { Spinner } from '../../../components/Spinner/Spinner';
import { resolveMediaUrl } from '../../../utils/media';
import type { CebuLocation } from '../../../types';
import './RegisterShelter.css';

function isValidExternalImageInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/media/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function ShelterImagePreview({ label, url }: { label: string; url: string }) {
  const trimmed = url.trim();
  const [status, setStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const resolved = trimmed ? resolveMediaUrl(trimmed) : null;
  const isHttpValid = isValidExternalImageInput(trimmed);

  useEffect(() => {
    if (!trimmed) {
      setStatus('idle');
      return;
    }
    if (!isHttpValid || !resolved) {
      setStatus('error');
      return;
    }
    setStatus('loading');
  }, [trimmed, isHttpValid, resolved]);

  if (!trimmed) return null;

  return (
    <div className="mt-2 rounded-xl border border-[var(--border-color)] p-2.5 bg-[var(--bg-surface-subtle)] space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-semibold">
        <span>{label} Preview</span>
        {status === 'loading' && <span className="text-[var(--text-muted)]">Loading preview...</span>}
        {status === 'loaded' && <span className="text-[#1F5B25] dark:text-[#9BE087]">Image loaded</span>}
        {status === 'error' && <span className="text-[#C62828] dark:text-[#FF8A80]">Unable to load image</span>}
      </div>
      {isHttpValid && resolved ? (
        <>
          <img
            key={resolved}
            src={resolved}
            alt={`${label} preview`}
            referrerPolicy="no-referrer"
            className={`w-full h-28 object-cover rounded-lg border border-[var(--border-color)] ${status === 'error' ? 'hidden' : ''}`}
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
          />
          {status === 'error' && (
            <p className="text-[11px] text-[#C62828] dark:text-[#FF8A80]">
              This URL could not be loaded as an image (it may point to a webpage, return 404, be expired, or block external hotlinking). Please use a direct HTTPS image link.
            </p>
          )}
        </>
      ) : (
        <p className="text-[11px] text-[#C62828] dark:text-[#FF8A80]">
          Please enter a valid direct http(s) image URL (temporary blob: or data: URLs cannot be saved).
        </p>
      )}
    </div>
  );
}

const pinIcon = L.divIcon({
  className: 'custom-map-marker-container',
  html: `<div style="width:26px;height:26px;border-radius:9999px;background:#F4435A;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);"></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

function MapClickPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

interface ShelterFormProps {
  mode?: 'create' | 'edit';
  shelterId?: string;
}

export function AdminShelterForm({ mode = 'create', shelterId }: ShelterFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: locationsData } = useQuery({
    queryKey: ['cebu-locations'],
    queryFn: () => coreApi.getLocations(),
  });
  const locations = extractResults<CebuLocation>(locationsData);

  const { data: existingShelter, isLoading: loadingExisting } = useQuery({
    queryKey: ['admin-shelter-detail', shelterId],
    queryFn: () => adminService.getShelter(shelterId!),
    enabled: mode === 'edit' && !!shelterId,
  });

  const [form, setForm] = useState({
    name: '',
    organization_type: 'shelter',
    contact_person: '',
    description: '',
    mission: '',
    animal_types: 'both',
    profile_image: '',
    cover_image: '',
    phone_number: '',
    email: '',
    facebook_url: '',
    website: '',
    province: 'Cebu',
    city: '',
    barangay: '',
    address: '',
    latitude: '10.3157',
    longitude: '123.8854',
    verification_status: 'pending',
    is_public: false,
    is_active: true,
    adoption_requirements: '',
    internal_notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existingShelter) {
      setForm({
        name: existingShelter.name || '',
        organization_type: existingShelter.organization_type || 'shelter',
        contact_person: existingShelter.contact_person || '',
        description: existingShelter.description || '',
        mission: existingShelter.mission || '',
        animal_types: existingShelter.animal_types || 'both',
        profile_image: existingShelter.profile_image || '',
        cover_image: existingShelter.cover_image || '',
        phone_number: existingShelter.phone_number || '',
        email: existingShelter.email || '',
        facebook_url: existingShelter.facebook_url || '',
        website: existingShelter.website || '',
        province: existingShelter.province || 'Cebu',
        city: existingShelter.city ? String(existingShelter.city) : '',
        barangay: existingShelter.barangay || '',
        address: existingShelter.address || '',
        latitude: existingShelter.latitude ? String(existingShelter.latitude) : '10.3157',
        longitude: existingShelter.longitude ? String(existingShelter.longitude) : '123.8854',
        verification_status: existingShelter.verification_status || 'pending',
        is_public: !!existingShelter.is_public,
        is_active: existingShelter.is_active !== false,
        adoption_requirements: existingShelter.adoption_requirements || '',
        internal_notes: existingShelter.internal_notes || '',
      });
    }
  }, [existingShelter]);

  if (mode === 'edit' && loadingExisting) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const latNum = Number(form.latitude) || 10.3157;
  const lngNum = Number(form.longitude) || 123.8854;

  const handleSubmit = async (e: React.FormEvent, publishOverride?: boolean) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!form.name.trim() || !form.address.trim() || !form.city) {
      setError('Shelter name, city/municipality, and complete address are required.');
      return;
    }

    if (!isValidExternalImageInput(form.profile_image) || !isValidExternalImageInput(form.cover_image)) {
      setError('Please enter valid http(s) image URLs for Shelter Logo URL and Cover Image URL (or leave them blank).');
      return;
    }

    const latVal = Number(form.latitude);
    const lngVal = Number(form.longitude);
    if (Number.isNaN(latVal) || latVal < -90 || latVal > 90 || Number.isNaN(lngVal) || lngVal < -180 || lngVal > 180) {
      setError('Please enter valid latitude (-90 to 90) and longitude (-180 to 180) coordinates.');
      return;
    }

    const shouldPublish = publishOverride !== undefined ? publishOverride : form.is_public;
    const verificationStatus = shouldPublish ? 'verified' : form.verification_status;

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        city: Number(form.city),
        latitude: latVal.toFixed(7),
        longitude: lngVal.toFixed(7),
        verification_status: verificationStatus,
        is_public: shouldPublish,
      };
      if (mode === 'edit' && shelterId) {
        await adminService.updateShelter(shelterId, payload);
      } else {
        await adminService.createShelter(payload);
      }
      queryClient.invalidateQueries({ queryKey: ['admin-shelters'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      navigate('/admin/shelters');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save shelter registration.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => handleSubmit(e)} className="dash-section">
      {error && <ErrorMessage message={error} />}

      <div className="dash-panel space-y-4">
        <h2 className="dash-panel__title">Basic Shelter Information</h2>
        <div className="dash-form-grid">
          <div>
            <label className="dash-field-label">Shelter Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Organization Type</label>
            <select
              value={form.organization_type}
              onChange={(e) => setForm({ ...form, organization_type: e.target.value })}
              className="dash-select w-full"
            >
              <option value="shelter">Animal Shelter</option>
              <option value="rescue_org">Rescue Organization</option>
              <option value="pound">City/Municipal Pound</option>
              <option value="foster_network">Foster Network</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Owner / Representative</label>
            <input
              type="text"
              value={form.contact_person}
              onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Supported Animal Types</label>
            <select
              value={form.animal_types}
              onChange={(e) => setForm({ ...form, animal_types: e.target.value })}
              className="dash-select w-full"
            >
              <option value="both">Dogs and Cats</option>
              <option value="dogs">Dogs Only</option>
              <option value="cats">Cats Only</option>
              <option value="other">Other Animals</option>
            </select>
          </div>
          <div>
            <label className="dash-field-label">Shelter Logo URL</label>
            <input
              type="url"
              value={form.profile_image}
              onChange={(e) => setForm({ ...form, profile_image: e.target.value })}
              placeholder="https://..."
              className="dash-input w-full"
            />
            <ShelterImagePreview label="Shelter Logo" url={form.profile_image} />
          </div>
          <div>
            <label className="dash-field-label">Cover Image URL</label>
            <input
              type="url"
              value={form.cover_image}
              onChange={(e) => setForm({ ...form, cover_image: e.target.value })}
              placeholder="https://..."
              className="dash-input w-full"
            />
            <ShelterImagePreview label="Cover Image" url={form.cover_image} />
          </div>
        </div>
        <div>
          <label className="dash-field-label">Description</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="dash-textarea w-full"
          />
        </div>
        <div>
          <label className="dash-field-label">Mission / Background</label>
          <textarea
            rows={2}
            value={form.mission}
            onChange={(e) => setForm({ ...form, mission: e.target.value })}
            className="dash-textarea w-full"
          />
        </div>
      </div>

      <div className="dash-panel space-y-4">
        <h2 className="dash-panel__title">Contact Information</h2>
        <div className="dash-form-grid">
          <div>
            <label className="dash-field-label">Phone Number</label>
            <input
              type="text"
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Facebook Page URL</label>
            <input
              type="url"
              value={form.facebook_url}
              onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Official Website</label>
            <input
              type="url"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="dash-input w-full"
            />
          </div>
        </div>
      </div>

      <div className="dash-panel space-y-4">
        <h2 className="dash-panel__title">Location & Map Pin</h2>
        <div className="dash-form-grid">
          <div>
            <label className="dash-field-label">Province</label>
            <input
              type="text"
              value={form.province}
              onChange={(e) => setForm({ ...form, province: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">City / Municipality *</label>
            <select
              required
              value={form.city}
              onChange={(e) => {
                const selected = locations.find((l) => String(l.id) === e.target.value);
                setForm((prev) => ({
                  ...prev,
                  city: e.target.value,
                  latitude: selected?.latitude ? String(selected.latitude) : prev.latitude,
                  longitude: selected?.longitude ? String(selected.longitude) : prev.longitude,
                }));
              }}
              className="dash-select w-full"
            >
              <option value="">Select City / Municipality</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="dash-field-label">Barangay</label>
            <input
              type="text"
              value={form.barangay}
              onChange={(e) => setForm({ ...form, barangay: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Complete Address *</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Latitude</label>
            <input
              type="text"
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Longitude</label>
            <input
              type="text"
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              className="dash-input w-full"
            />
          </div>
        </div>
        <p className="text-xs text-[var(--text-muted)]">Click anywhere on the map to set the shelter coordinates:</p>
        <div className="shelter-form__map">
          <MapContainer center={[latNum, lngNum]} zoom={12} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickPicker
              onPick={(lat, lng) => setForm((prev) => ({ ...prev, latitude: String(lat), longitude: String(lng) }))}
            />
            <Marker position={[latNum, lngNum]} icon={pinIcon} />
          </MapContainer>
        </div>
      </div>

      <div className="dash-panel space-y-4">
        <h2 className="dash-panel__title">Administrative Controls</h2>
        <div className="dash-form-grid">
          <div>
            <label className="dash-field-label">Verification Status</label>
            <select
              value={form.verification_status}
              onChange={(e) => setForm({ ...form, verification_status: e.target.value })}
              className="dash-select w-full"
            >
              <option value="unverified">Unverified</option>
              <option value="pending">Pending Review</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div className="flex items-center gap-6 pt-6 text-xs font-bold">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              />
              Account Active
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_public}
                onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
              />
              Published Publicly
            </label>
          </div>
        </div>
        <div>
          <label className="dash-field-label">Adoption Requirements</label>
          <textarea
            rows={2}
            value={form.adoption_requirements}
            onChange={(e) => setForm({ ...form, adoption_requirements: e.target.value })}
            className="dash-textarea w-full"
          />
        </div>
        <div>
          <label className="dash-field-label">Internal Administrator Notes (Never shown publicly)</label>
          <textarea
            rows={2}
            value={form.internal_notes}
            onChange={(e) => setForm({ ...form, internal_notes: e.target.value })}
            className="dash-textarea w-full"
          />
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => navigate('/admin/shelters')}>
          Cancel
        </Button>
        {mode === 'create' ? (
          <>
            <Button type="button" variant="outline" isLoading={submitting} onClick={(e) => handleSubmit(e, false)}>
              Save as Draft
            </Button>
            <Button type="button" variant="primary" isLoading={submitting} onClick={(e) => handleSubmit(e, true)}>
              Register & Publish
            </Button>
          </>
        ) : (
          <Button type="submit" variant="primary" isLoading={submitting}>
            Save Changes
          </Button>
        )}
      </div>
    </form>
  );
}

export function RegisterShelter() {
  return <AdminShelterForm mode="create" />;
}
