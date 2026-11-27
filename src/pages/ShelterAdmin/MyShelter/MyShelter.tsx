import { SafeImage } from '../../../components/SafeImage/SafeImage';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Globe, Info, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { resolveMediaUrl } from '../../../utils/media';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './MyShelter.css';

export function MyShelter() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['my-shelter'],
    queryFn: () => shelterAdminService.getMyShelter(),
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
  const adminEmail = data.platform_admin_contact?.email;
  const coverUrl = resolveMediaUrl(shelter.cover_image);
  const logoUrl = resolveMediaUrl(shelter.profile_image);

  return (
    <div className="dash-section">
      <div className="dash-alert-banner dash-alert-banner--info flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Shelter information is managed by the SurFur Platform Administrator. To request updates to your shelter&apos;s information, please contact the SurFur Administrator.
          </span>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to="/shelter/contact-admin?type=update_shelter"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#D4FFC6] text-[#1F5B25] border border-[#9BE087] hover:bg-[#C2F8B1]"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Contact Administrator
          </Link>
          {adminEmail && (
            <a
              href={`mailto:${adminEmail}?subject=${encodeURIComponent(`Shelter Update Request: ${shelter.name}`)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-[#2A1A2A] text-[var(--text-primary)] border border-[var(--border-color)]"
            >
              <Mail className="h-3.5 w-3.5" /> Email Admin
            </a>
          )}
        </div>
      </div>

      <div className="dash-panel space-y-4">
        {coverUrl && (
          <SafeImage
            src={coverUrl}
            alt={`${shelter.name} cover`}
            className="w-full h-40 object-cover rounded-xl border border-[var(--border-color)]"
          />
        )}
        <div className="flex flex-wrap items-center gap-4">
          {logoUrl && (
            <SafeImage
              src={logoUrl}
              alt={shelter.name}
              className="h-16 w-16 rounded-2xl object-cover border border-[var(--border-color)]"
            />
          )}
          <div className="space-y-1">
            <h2 className="text-xl font-black">{shelter.name}</h2>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={data.verification_status} />
              <StatusBadge status={data.is_public ? 'public' : 'draft'} label={data.is_public ? 'Published' : 'Unpublished'} />
              <StatusBadge status={data.is_active ? 'active' : 'inactive'} />
            </div>
          </div>
        </div>
      </div>

      <div className="dash-panel space-y-4">
        <h3 className="dash-panel__title">Official Shelter Information (Read-Only)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-[var(--text-muted)] block">Address & Municipality</span>
            <span className="font-semibold inline-flex items-center gap-1 mt-0.5">
              <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              {shelter.address} ({shelter.city_detail?.name || 'Cebu'})
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Contact Number</span>
            <span className="font-semibold inline-flex items-center gap-1 mt-0.5">
              <Phone className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              {shelter.phone_number || 'Not provided'}
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Email Address</span>
            <span className="font-semibold inline-flex items-center gap-1 mt-0.5">
              <Mail className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              {shelter.email || 'Not provided'}
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Website</span>
            <span className="font-semibold inline-flex items-center gap-1 mt-0.5">
              <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              {shelter.website || 'Not provided'}
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Animal Types</span>
            <span className="font-semibold capitalize">{shelter.animal_types || 'Both'}</span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] block">Coordinates</span>
            <span className="font-semibold">
              {shelter.latitude}, {shelter.longitude}
            </span>
          </div>
        </div>

        <div className="space-y-3 text-xs pt-2 border-t border-[var(--border-color)]">
          <div>
            <span className="text-[var(--text-muted)] block">Description</span>
            <p className="leading-relaxed mt-0.5">{shelter.description || 'No description provided.'}</p>
          </div>
          {shelter.mission && (
            <div>
              <span className="text-[var(--text-muted)] block">Mission</span>
              <p className="leading-relaxed mt-0.5">{shelter.mission}</p>
            </div>
          )}
          {shelter.adoption_requirements && (
            <div>
              <span className="text-[var(--text-muted)] block">Adoption Requirements</span>
              <p className="leading-relaxed mt-0.5">{shelter.adoption_requirements}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
