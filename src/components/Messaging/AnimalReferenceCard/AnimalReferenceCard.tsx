import { Link } from 'react-router-dom';
import { ExternalLink, PawPrint } from 'lucide-react';
import type { RelatedPetDetail } from '../../../api/messaging';
import { SafeImage } from '../../SafeImage/SafeImage';
import { StatusBadge } from '../../StatusBadge/StatusBadge';
import './AnimalReferenceCard.css';

interface AnimalReferenceCardProps {
  pet: RelatedPetDetail;
  viewerRole?: 'adopter' | 'shelter_admin' | 'platform_admin';
}

export function AnimalReferenceCard({ pet, viewerRole = 'adopter' }: AnimalReferenceCardProps) {
  const detailsUrl = viewerRole === 'shelter_admin' ? `/shelter/animals/${pet.id}` : `/pets/${pet.id}`;
  const canView = !pet.unavailable || viewerRole === 'shelter_admin';

  return (
    <div className="animal-ref-card">
      <div className="animal-ref-card__thumb">
        <SafeImage src={pet.primary_image ?? undefined} alt={pet.name} />
      </div>
      <div className="animal-ref-card__body">
        <div className="animal-ref-card__top">
          <span className="animal-ref-card__name">
            <PawPrint className="h-3.5 w-3.5 shrink-0 text-[#F4435A] dark:text-[#F48FB1]" />
            {pet.name}
          </span>
          {pet.adoption_status && <StatusBadge status={pet.adoption_status} />}
        </div>
        <p className="animal-ref-card__meta">
          {pet.unavailable
            ? 'This listing is currently unavailable or archived.'
            : [pet.species, pet.breed, pet.age_category].filter(Boolean).join(' · ')}
        </p>
        {canView && (
          <Link to={detailsUrl} className="animal-ref-card__link">
            View Animal Details <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}
