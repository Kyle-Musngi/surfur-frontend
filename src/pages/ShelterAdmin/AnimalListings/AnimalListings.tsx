import { SafeImage } from '../../../components/SafeImage/SafeImage';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye, Info, MessageCircle, PlusCircle, Search } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { extractResults } from '../../../utils/apiHelpers';
import { getPetPrimaryImageUrl } from '../../../utils/media';
import { DEFAULT_PET_IMAGE } from '../../../utils/constants';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import './AnimalListings.css';

export function ShelterAnimalListings() {
  const { user } = useAuth();
  const shelterSlug = user?.assigned_shelter?.slug || '';
  const [search, setSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shelter-animals-readonly', shelterSlug],
    queryFn: () => shelterAdminService.listMyAnimals(shelterSlug),
    enabled: !!shelterSlug,
  });

  if (!shelterSlug) {
    return (
      <div className="dash-alert-banner dash-alert-banner--warning">
        <span>No shelter assigned to your account. Contact the SurFur Platform Administrator.</span>
      </div>
    );
  }

  const allPets = extractResults<any>(data);
  const filtered = allPets.filter((p) => {
    if (p.is_archived) return false;
    if (search && !`${p.name} ${p.breed}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (speciesFilter && p.species !== speciesFilter) return false;
    if (statusFilter && p.adoption_status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="dash-section shelter-animals-listings">
      <div className="dash-alert-banner dash-alert-banner--info flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Animal listings are managed by the SurFur Platform Administrator. Contact the administrator to request a new animal listing or changes to existing listings.
          </span>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link to="/shelter/contact-admin?type=add_animal">
            <Button size="sm" variant="primary">
              <PlusCircle className="h-3.5 w-3.5 mr-1" /> Request to Add an Animal
            </Button>
          </Link>
          <Link to="/shelter/contact-admin">
            <Button size="sm" variant="outline">
              <MessageCircle className="h-3.5 w-3.5 mr-1" /> Contact Administrator
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">Animals Listings (Read-Only)</h2>
          <p className="text-xs text-[var(--text-muted)]">
            View animals currently assigned to {user?.assigned_shelter?.name}.
          </p>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or breed..."
            className="dash-input dash-input--with-icon w-full"
          />
        </div>
        <select value={speciesFilter} onChange={(e) => setSpeciesFilter(e.target.value)} className="dash-select">
          <option value="">All Species</option>
          <option value="dog">Dogs</option>
          <option value="cat">Cats</option>
          <option value="other">Other</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="dash-select">
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="pending">Pending</option>
          <option value="adopted">Adopted</option>
          <option value="hold">On Hold</option>
          <option value="unavailable">Unavailable</option>
        </select>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No animal listings found" description="Try adjusting your search or filter criteria." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Animal</th>
                <th>Species / Breed</th>
                <th>Age / Sex</th>
                <th>Adoption Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((pet: any) => {
                const imgUrl = getPetPrimaryImageUrl(pet) || DEFAULT_PET_IMAGE;
                return (
                  <tr key={pet.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <SafeImage
                          src={imgUrl}
                          alt={pet.name}
                          className="h-14 w-14 rounded-lg object-cover border border-[var(--border-color)] shrink-0"
                        />
                        <span className="font-bold">{pet.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="capitalize">{pet.species}</span>
                      {pet.breed ? ` · ${pet.breed}` : ''}
                    </td>
                    <td className="capitalize">
                      {pet.age_category} · {pet.sex}
                    </td>
                    <td>
                      <StatusBadge status={pet.adoption_status} />
                    </td>
                    <td>
                      <Link to={`/shelter/animals/${pet.id}`} className="surfur-back-btn">
                          <Eye className="h-3.5 w-3.5 mr-1" /> View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
