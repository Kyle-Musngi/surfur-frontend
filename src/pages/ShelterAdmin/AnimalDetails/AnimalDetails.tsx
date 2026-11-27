import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Camera, Edit3, Info, MessageCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { resolveMediaUrl } from '../../../utils/media';
import { DEFAULT_PET_IMAGE } from '../../../utils/constants';
import { BackButton } from '../../../components/BackButton/BackButton';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './AnimalDetails.css';

export function ShelterAnimalDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const assignedShelterSlug = user?.assigned_shelter?.slug;

  const { data: pet, isLoading, isError, error } = useQuery({
    queryKey: ['shelter-animal-detail', id],
    queryFn: () => shelterAdminService.getAnimalDetail(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError || !pet || (assignedShelterSlug && pet.shelter_slug !== assignedShelterSlug)) {
    return (
      <div className="dash-section">
        <div>
          <BackButton label="Back to Animal Listings" to="/shelter/animals" />
        </div>
        <ErrorMessage
          message={
            isError
              ? getApiErrorMessage(error, 'Animal record not found or not assigned to your shelter.')
              : 'You do not have permission to view animal records from another shelter.'
          }
        />
      </div>
    );
  }

  const primaryUrl = resolveMediaUrl(pet.primary_image) || DEFAULT_PET_IMAGE;

  return (
    <div className="dash-section max-w-4xl">
      <div>
        <BackButton label="Back to Animal Listings" to="/shelter/animals" />
      </div>

      <div className="dash-alert-banner dash-alert-banner--info flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Animal listings are managed by the SurFur Platform Administrator. If you need to add an animal or request changes to an existing listing, please contact the SurFur Administrator.
          </span>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to={`/shelter/contact-admin?type=update_animal&pet=${pet.id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#D4FFC6] text-[#1F5B25] border border-[#9BE087]"
          >
            <Edit3 className="h-3.5 w-3.5" /> Request Information Update
          </Link>
          <Link
            to={`/shelter/contact-admin?type=update_photo&pet=${pet.id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#FFEBF1] text-[#9E214F] border border-[#FF81AB]"
          >
            <Camera className="h-3.5 w-3.5" /> Request Photograph Update
          </Link>
          <Link
            to={`/shelter/contact-admin?pet=${pet.id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-[#2A1A2A] border border-[var(--border-color)]"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Contact Administrator
          </Link>
        </div>
      </div>

      <div className="dash-panel space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black">{pet.name}</h2>
            <p className="text-xs text-[var(--text-muted)] capitalize">
              {pet.species} {pet.breed ? `· ${pet.breed}` : ''} · {pet.age_category} · {pet.sex} · {pet.size}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={pet.adoption_status} />
            <StatusBadge status={pet.is_published ? 'public' : 'draft'} label={pet.is_published ? 'Published' : 'Draft'} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-3">
            <img
              src={primaryUrl}
              alt={pet.name}
              className="w-full h-64 object-cover rounded-2xl border border-[var(--border-color)]"
            />
            {Array.isArray(pet.images) && pet.images.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {pet.images.map((img: any) => (
                  <img
                    key={img.id}
                    src={resolveMediaUrl(img.image_url) || primaryUrl}
                    alt={pet.name}
                    className="h-16 w-16 rounded-xl object-cover border border-[var(--border-color)]"
                  />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-[var(--text-muted)] block">Assigned Shelter</span>
              <span className="font-bold">{pet.shelter_name}</span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Color / Markings</span>
              <span className="font-semibold">{pet.color || 'Not specified'}</span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Medical & Care Status</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                <StatusBadge status={pet.is_vaccinated ? 'verified' : 'pending'} label={pet.is_vaccinated ? 'Vaccinated' : 'Not Vaccinated'} />
                <StatusBadge status={pet.is_sterilized ? 'verified' : 'pending'} label={pet.is_sterilized ? 'Spayed/Neutered' : 'Intact'} />
                {pet.is_dewormed && <StatusBadge status="verified" label="Dewormed" />}
                {pet.has_special_needs && <StatusBadge status="warning" label="Special Needs" />}
              </div>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Description</span>
              <p className="leading-relaxed mt-0.5">{pet.description || 'No description provided.'}</p>
            </div>
            {pet.personality && (
              <div>
                <span className="text-[var(--text-muted)] block">Personality</span>
                <p className="leading-relaxed mt-0.5">{pet.personality}</p>
              </div>
            )}
            {pet.health_notes && (
              <div>
                <span className="text-[var(--text-muted)] block">Health Notes</span>
                <p className="leading-relaxed mt-0.5">{pet.health_notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
