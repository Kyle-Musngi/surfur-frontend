import { AnimalProfile } from '../../../components/AnimalProfile/AnimalProfile';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Camera, Edit3, MessageCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { BackButton } from '../../../components/BackButton/BackButton';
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
          <BackButton label="Back to Animals Listings" to="/shelter/animals" />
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

  return (
    <div className="dash-section">
      <div><BackButton label="Back to Animals Listings" to="/shelter/animals" /></div>
      <AnimalProfile pet={pet} notice={
        <section className="dash-alert-banner dash-alert-banner--info animal-management-notice">
          <h3>Animals Listings Management</h3>
          <p>Animal listings are managed by the SurFur Platform Administrator. To request changes to this animal's information or photographs, please contact the administrator using the options below.</p>
          <div className="animal-profile__actions">
            <Link to={`/shelter/contact-admin?type=update_animal&pet=${pet.id}`} className="surfur-back-btn"><Edit3 size={18} /> Request Information Update</Link>
            <Link to={`/shelter/contact-admin?type=update_photo&pet=${pet.id}`} className="surfur-back-btn"><Camera size={18} /> Request Photograph Update</Link>
            <Link to={`/shelter/contact-admin?pet=${pet.id}`} className="surfur-back-btn"><MessageCircle size={18} /> Contact Administrator</Link>
          </div>
        </section>
      } />
    </div>
  );
}
