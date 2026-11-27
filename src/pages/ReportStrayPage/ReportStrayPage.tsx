import { IMAGE_ACCEPT, IMAGE_FORMAT_LABEL, isSupportedImage, needsImageConversion } from '../../utils/imageUploads';
import { SafeImage } from '../../components/SafeImage/SafeImage';
import './ReportStrayPage.css';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Image,
  MapPin,
  Search,
  ShieldCheck,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { reportsApi } from '../../api/reports';
import { coreApi } from '../../api/core';
import { getApiErrorMessage } from '../../api/client';
import { Button } from '../../components/Button/Button';
import { BackButton } from '../../components/BackButton/BackButton';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { useAuth } from '../../contexts/AuthContext';
import type { CebuLocation } from '../../types';
import { extractResults } from '../../utils/apiHelpers';
import { formatDate } from '../../utils/formatters';
import { isValidEmail, isValidPhMobile, sanitizePhMobileInput } from '../../utils/validation';

export function ReportStrayPage() {
  const { user, isAuthenticated } = useAuth();
  const isRegisteredAdopter = Boolean(isAuthenticated && user?.role === 'adopter');
  const [guestMode, setGuestMode] = useState(false);

  const [animalType, setAnimalType] = useState('dog');
  const [estimatedCount, setEstimatedCount] = useState(1);
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState('');
  const [urgency, setUrgency] = useState('medium');
  const [cityId, setCityId] = useState<number | undefined>(undefined);
  const [barangay, setBarangay] = useState('');
  const [locationDesc, setLocationDesc] = useState('');
  const [extraLocation, setExtraLocation] = useState('');
  const [reporterName, setReporterName] = useState(user?.full_name || '');
  const [reporterEmail, setReporterEmail] = useState(user?.email || '');
  const [reporterPhone, setReporterPhone] = useState(() => sanitizePhMobileInput(user?.phone_number || ''));
  const [preferredContact, setPreferredContact] = useState('phone');
  const [honeypot, setHoneypot] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoFileName, setPhotoFileName] = useState<string>('');
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<any | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasUnsavedChanges = Boolean(
    description.trim() ||
      condition.trim() ||
      cityId ||
      barangay.trim() ||
      locationDesc.trim() ||
      extraLocation.trim() ||
      photoFile ||
      photoUrl.trim()
  );

  const handleBackToOptions = () => {
    if (hasUnsavedChanges) {
      setShowDiscardConfirm(true);
    } else {
      setGuestMode(false);
    }
  };

  useEffect(() => {
    if (user) {
      setReporterName((prev) => prev || user.full_name || '');
      setReporterEmail((prev) => prev || user.email || '');
      setReporterPhone((prev) => prev || sanitizePhMobileInput(user.phone_number || ''));
    }
  }, [user]);

  const { data: locationsData } = useQuery({
    queryKey: ['locations'],
    queryFn: () => coreApi.getLocations(),
  });
  const locations = extractResults<CebuLocation>(locationsData);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!isSupportedImage(file)) {
        setError('Please select a supported raster photograph. SVG and camera RAW are not accepted.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Image file size must not exceed 5 MB.');
        return;
      }
      setError(null);
      setPhotoFile(file);
      setPhotoFileName(file.name);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidPhMobile(reporterPhone)) {
      setError('Please enter a valid 11-digit Philippine mobile number starting with 09.');
      return;
    }

    const trimmedEmail = reporterEmail.trim();
    if (!isValidEmail(trimmedEmail)) {
      setError('Please enter a valid email address, such as name@gmail.com.');
      return;
    }

    if (!cityId) {
      setError('Please select a Cebu municipality or city.');
      return;
    }

    if (!consent) {
      setError('Please acknowledge the privacy & responsible reporting consent.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('animal_type', animalType);
      fd.append('estimated_animal_count', String(estimatedCount));
      fd.append('animal_description', description.trim());
      fd.append('animal_condition', condition.trim());
      fd.append('urgency', urgency);
      fd.append('city', String(cityId));
      fd.append('barangay', barangay.trim());
      fd.append('location_description', locationDesc.trim());
      fd.append('additional_location_instructions', extraLocation.trim());
      fd.append('sighted_at', new Date().toISOString());
      fd.append('reporter_name', reporterName.trim());
      fd.append('reporter_email', trimmedEmail);
      fd.append('reporter_phone', reporterPhone.trim());
      fd.append('preferred_contact_method', preferredContact);
      fd.append('data_processing_consent', 'true');
      if (honeypot) fd.append('honeypot', honeypot);
      if (photoFile) {
        fd.append('photo', photoFile);
      } else if (photoUrl.trim()) {
        fd.append('image_urls', JSON.stringify([photoUrl.trim()]));
      }

      const res = await reportsApi.submit(fd);
      setSubmittedReport(res);
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Failed to submit stray report.'));
    } finally {
      setSubmitting(false);
    }
  };

  const showForm = isRegisteredAdopter || guestMode;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FCE4EC] dark:bg-[#382338] text-[#F4435A] dark:text-[#F48FB1] text-xs font-bold border border-[#F1D5DF] dark:border-[#4D2E4D]">
          <AlertTriangle className="h-3.5 w-3.5" /> Community Welfare Desk
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[#352633] dark:text-[#FCE4EC] tracking-tight">
          Report a Stray or Injured Animal in Cebu
        </h1>
        <p className="text-xs sm:text-sm text-[#786875] dark:text-[#C9B8C7] max-w-2xl mx-auto leading-relaxed">
          Report animals in need using your SurFur account or submit a Quick Report as a guest. Reporter contact details are kept strictly confidential.
        </p>
      </div>

      {/* Emergency Rescue Assistance Banner */}
      <div className="bg-[#FCE4EC] dark:bg-[#2A1A2A] p-5 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] text-xs text-[#352633] dark:text-[#FCE4EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-[#F4435A] shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-[#F4435A] dark:text-[#F48FB1]">Is the animal in immediate danger?</span>
            <p className="text-[11px] mt-0.5 text-[#786875] dark:text-[#C9B8C7] leading-relaxed">
              SurFur coordinates reports with partner organizations and does not operate a 24-hour emergency dispatch. For life-threatening trauma, contact a nearby rescue organization or veterinary clinic directly.
            </p>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link to="/shelters">
            <Button size="sm" variant="outline">Shelter Directory</Button>
          </Link>
          <Link to="/map">
            <Button size="sm" variant="outline">
              <MapPin className="h-3.5 w-3.5 mr-1" /> Shelter Map
            </Button>
          </Link>
        </div>
      </div>

      {submittedReport ? (
        <div className="bg-white dark:bg-[#2A1A2A] p-8 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#DDF5D5] text-[#224424] dark:bg-[#253826] dark:text-[#DDF5D5] flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-black text-[#352633] dark:text-[#FCE4EC]">
            Thank You for Helping an Animal in Need
          </h2>
          <p className="text-xs text-[#786875] dark:text-[#C9B8C7] max-w-lg mx-auto">
            Submitted on {formatDate(submittedReport.created_at)} · Status: <strong className="capitalize">{submittedReport.status}</strong>. Note that submission logs your report for coordinator review and does not guarantee immediate rescue.
          </p>

          <div className="max-w-md mx-auto p-4 rounded-2xl bg-[#FCE4EC] dark:bg-[#382338] border border-[#F1D5DF] dark:border-[#4D2E4D] space-y-2 text-xs">
            <div>
              <span className="text-[#786875] dark:text-[#C9B8C7] block">Report Reference Number</span>
              <span className="font-mono text-base font-black text-[#F4435A] dark:text-[#F48FB1]">
                {submittedReport.report_number}
              </span>
            </div>
            {submittedReport.tracking_token && (
              <div className="pt-2 border-t border-[#F1D5DF] dark:border-[#4D2E4D]">
                <span className="text-[#786875] dark:text-[#C9B8C7] block">
                  Private Tracking Access Token (Save this now — shown once)
                </span>
                <code className="block font-mono text-xs font-bold break-all mt-1 select-all">
                  {submittedReport.tracking_token}
                </code>
              </div>
            )}
          </div>

          <div className="pt-3 flex flex-wrap justify-center gap-2.5">
            {submittedReport.tracking_token ? (
              <Link to={`/report/track?ref=${encodeURIComponent(submittedReport.report_number)}&token=${encodeURIComponent(submittedReport.tracking_token)}`}>
                <Button size="sm" variant="primary">Track My Report</Button>
              </Link>
            ) : (
              <Link to="/my-reports">
                <Button size="sm" variant="primary">View My Stray Reports</Button>
              </Link>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard?.writeText(submittedReport.report_number);
                setCopiedRef(true);
                setTimeout(() => setCopiedRef(false), 2000);
              }}
            >
              <Copy className="h-3.5 w-3.5 mr-1" /> {copiedRef ? 'Copied!' : 'Copy Report Reference'}
            </Button>
            <Link to="/">
              <Button size="sm" variant="outline">Return to Homepage</Button>
            </Link>
            {!isAuthenticated && (
              <Link to="/register">
                <Button size="sm" variant="outline">Create an Account</Button>
              </Link>
            )}
          </div>
        </div>
      ) : !showForm ? (
        /* Public Landing Page Options */
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Option 1: Report with an Account (Recommended) */}
            <div className="bg-white dark:bg-[#2A1A2A] p-6 rounded-3xl border-2 border-[#D4FFC6] dark:border-[#F48FB1]/50 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4FFC6] text-[#166534] text-[11px] font-extrabold">
                    <UserCheck className="h-3.5 w-3.5" /> Recommended
                  </span>
                </div>
                <h2 className="text-xl font-black text-[#352633] dark:text-[#FCE4EC]">Report with an Account</h2>
                <ul className="space-y-1.5 text-xs text-[#786875] dark:text-[#C9B8C7] list-disc list-inside">
                  <li>Personal reporting history in My Stray Reports</li>
                  <li>Real-time rescue progress tracking & timeline</li>
                  <li>In-app & email notifications on rescue updates</li>
                  <li>Easier follow-up communication with coordinators</li>
                </ul>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link to="/login" state={{ from: '/report', message: 'Log in to submit a stray report with full tracking and notifications.' }} className="flex-1">
                  <Button size="md" variant="primary" className="w-full font-bold">
                    Log In to Report
                  </Button>
                </Link>
                <Link to="/register" state={{ from: '/report' }} className="flex-1">
                  <Button size="md" variant="outline" className="w-full font-bold">
                    Create an Account
                  </Button>
                </Link>
              </div>
            </div>

            {/* Option 2: Quick Report as Guest */}
            <div className="bg-white dark:bg-[#2A1A2A] p-6 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFEBF1] dark:bg-[#382338] text-[#F4435A] dark:text-[#F48FB1] text-[11px] font-extrabold">
                  <ShieldCheck className="h-3.5 w-3.5" /> No Account Needed
                </span>
                <h2 className="text-xl font-black text-[#352633] dark:text-[#FCE4EC]">Quick Report</h2>
                <p className="text-xs text-[#786875] dark:text-[#C9B8C7] leading-relaxed">
                  Help an animal in need without creating an account. You will receive a unique report reference and secure tracking token to monitor rescue updates.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="md" variant="primary" className="flex-1 font-bold" onClick={() => setGuestMode(true)}>
                  Continue as Guest
                </Button>
                <Link to="/report/track" className="flex-1">
                  <Button size="md" variant="outline" className="w-full font-bold">
                    <Search className="h-3.5 w-3.5 mr-1.5" /> Track a Report
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* How It Works */}
          <div className="bg-white dark:bg-[#2A1A2A] p-6 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] space-y-4">
            <h3 className="text-base font-black text-[#352633] dark:text-[#FCE4EC]">How Stray Reporting Works</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#FFEBF1]/50 dark:bg-[#382338]/50">
                <strong className="block mb-1 text-[#F4435A] dark:text-[#F48FB1]">1. Submit Details</strong>
                <p className="text-[#786875] dark:text-[#C9B8C7]">Share the animal&apos;s condition, landmark location, and photo if safe to capture.</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FFEBF1]/50 dark:bg-[#382338]/50">
                <strong className="block mb-1 text-[#F4435A] dark:text-[#F48FB1]">2. Coordinator Review</strong>
                <p className="text-[#786875] dark:text-[#C9B8C7]">Platform coordinators verify the report and assign it to an available rescue shelter.</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FFEBF1]/50 dark:bg-[#382338]/50">
                <strong className="block mb-1 text-[#F4435A] dark:text-[#F48FB1]">3. Track Progress</strong>
                <p className="text-[#786875] dark:text-[#C9B8C7]">Follow status updates via My Stray Reports or your private guest tracking token.</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Stray Reporting Form (Registered Adopter or Guest) */
        <form onSubmit={handleSubmit} noValidate className="bg-white dark:bg-[#2A1A2A] p-6 sm:p-8 rounded-3xl border border-[#F1D5DF] dark:border-[#4D2E4D] shadow-sm space-y-6 text-xs">
          <div className="space-y-3 pb-4 border-b border-[var(--border-color)]">
            {!isRegisteredAdopter && (
              <div>
                <BackButton label="Back to Reporting Options" onClick={handleBackToOptions} />
              </div>
            )}
            <div>
              <h2 className="text-xl font-black text-[#352633] dark:text-[#FCE4EC]">
                {isRegisteredAdopter ? `Stray Animal Report (${user?.full_name})` : 'Quick Guest Stray Report'}
              </h2>
              <p className="text-xs text-[#786875] dark:text-[#C9B8C7] mt-1">
                Provide information about an animal in need of assistance.
              </p>
            </div>
          </div>

          {error && <ErrorMessage message={error} />}

          {/* Honeypot anti-bot field */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />

          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#786875] dark:text-[#C9B8C7]">1. Animal Information</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { val: 'dog', label: '🐶 Stray Dog' },
                { val: 'cat', label: '🐱 Stray Cat' },
                { val: 'other', label: '🐾 Other' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setAnimalType(opt.val)}
                  className={`p-3 rounded-2xl font-bold border transition-all cursor-pointer ${
                    animalType === opt.val
                      ? 'bg-[#FCE4EC] dark:bg-[#382338] text-[#F4435A] dark:text-[#F48FB1] border-[#F4435A] dark:border-[#F48FB1]'
                      : 'border-[#F1D5DF] dark:border-[#4D2E4D] text-[#786875] dark:text-[#C9B8C7]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold mb-1">Estimated Animals</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={estimatedCount}
                  onChange={(e) => setEstimatedCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Health Condition / Injuries</label>
                <input
                  type="text"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  placeholder="e.g. Limping, malnourished"
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Urgency Priority *</label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] font-semibold outline-none"
                >
                  <option value="low">Low - Observation</option>
                  <option value="medium">Medium - Stray, Healthy</option>
                  <option value="high">High - Prompt Attention</option>
                  <option value="critical">Critical - Immediate Risk</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Physical Description *</label>
              <textarea
                required
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Color, markings, collar/tags, approximate size..."
                className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
              />
            </div>

            <div className="p-4 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] space-y-3">
              <label className="block font-bold">Upload a Photo (JPG, JPEG, PNG, WebP · Max 5 MB)</label>
              <div className="flex items-center gap-3">
                {photoPreview ? (
                  <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-[#F1D5DF] shrink-0">
                    {photoFile && needsImageConversion(photoFile) ? <p role="status" className="p-4">Preview available after upload and conversion.</p> : <SafeImage src={photoPreview} alt="Stray preview" className="w-full h-full object-cover" />}
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview('');
                        setPhotoFileName('');
                      }}
                      className="absolute top-0.5 right-0.5 p-0.5 bg-black/70 text-white rounded-full cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-[#F1D5DF] flex items-center justify-center shrink-0 text-[#786875]">
                    <Image className="w-6 h-6 opacity-60" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    id="stray-photo-upload"
                    accept={IMAGE_ACCEPT}
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="stray-photo-upload"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#FFEBF1] text-[#F4435A] border border-[#F1D5DF] dark:bg-[#382338] dark:text-[#FCE4EC] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {photoFileName ? 'Change Photo' : 'Choose Photo File'}
                  </label>
                  <p className="text-[10px] text-[#786875] mt-1 truncate">
                    {photoFileName || `${IMAGE_FORMAT_LABEL}. Max 5 MB; animated images use the first frame.`}
                  </p>
                </div>
              </div>
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="Or external Image URL (https://...)"
                className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none text-xs"
              />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-[var(--border-color)]">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#786875] dark:text-[#C9B8C7]">2. Location Sighted</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold mb-1">Cebu Municipality / City *</label>
                <select
                  required
                  value={cityId || ''}
                  onChange={(e) => setCityId(Number(e.target.value))}
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] font-semibold outline-none"
                >
                  <option value="">Select Municipality...</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.location_type})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Barangay</label>
                <input
                  type="text"
                  value={barangay}
                  onChange={(e) => setBarangay(e.target.value)}
                  placeholder="e.g. Lahug"
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Street / Landmark *</label>
                <input
                  type="text"
                  required
                  value={locationDesc}
                  onChange={(e) => setLocationDesc(e.target.value)}
                  placeholder="e.g. Near Banilad flyover"
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Additional Location Instructions</label>
                <input
                  type="text"
                  value={extraLocation}
                  onChange={(e) => setExtraLocation(e.target.value)}
                  placeholder="Gate color, alley details..."
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-[var(--border-color)]">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#786875] dark:text-[#C9B8C7]">3. Reporter Details (Confidential)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">PH Mobile Number *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  pattern="09[0-9]{9}"
                  required
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(sanitizePhMobileInput(e.target.value))}
                  placeholder="09XXXXXXXXX"
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Preferred Contact</label>
                <select
                  value={preferredContact}
                  onChange={(e) => setPreferredContact(e.target.value)}
                  className="w-full p-2.5 rounded-2xl border border-[#F1D5DF] dark:border-[#4D2E4D] outline-none"
                >
                  <option value="phone">Mobile Phone</option>
                  <option value="email">Email Address</option>
                  <option value="any">Either</option>
                </select>
              </div>
            </div>
          </div>

          <label className="flex items-start gap-2 cursor-pointer text-[#786875] dark:text-[#C9B8C7] pt-2 border-t border-[var(--border-color)]">
            <input
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 rounded text-[#F4435A]"
            />
            <span>
              I confirm this report is truthful and consent to SurFur using my contact information for rescue coordination under RA 10173.
            </span>
          </label>

          <Button type="submit" size="lg" className="w-full font-bold" isLoading={submitting} disabled={!consent}>
            Submit Community Stray Report
          </Button>
        </form>
      )}

      <ConfirmDialog
        open={showDiscardConfirm}
        title="Discard Unsubmitted Report?"
        message="Your report has not been submitted. Are you sure you want to go back?"
        confirmLabel="Go Back"
        cancelLabel="Stay on Page"
        variant="danger"
        onCancel={() => setShowDiscardConfirm(false)}
        onConfirm={() => {
          setShowDiscardConfirm(false);
          setGuestMode(false);
        }}
      />
    </div>
  );
}
