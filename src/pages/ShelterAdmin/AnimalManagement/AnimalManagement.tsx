import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusCircle, Search } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { extractResults } from '../../../utils/apiHelpers';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { ConfirmDialog } from '../../../components/ConfirmDialog/ConfirmDialog';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import './AnimalManagement.css';

export function AnimalManagement() {
  const { user } = useAuth();
  const shelterSlug = user?.assigned_shelter?.slug || '';
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [archiveTarget, setArchiveTarget] = useState<any | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shelter-animals-mgmt', shelterSlug],
    queryFn: () => shelterAdminService.listMyAnimals(shelterSlug),
    enabled: !!shelterSlug,
  });

  const archiveMutation = useMutation({
    mutationFn: (petId: string) => shelterAdminService.archiveAnimal(petId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shelter-animals-mgmt', shelterSlug] });
      queryClient.invalidateQueries({ queryKey: ['my-shelter-stats'] });
      setArchiveTarget(null);
      setFeedback({ type: 'success', text: 'Animal listing archived (adoption history preserved).' });
    },
    onError: (err) => {
      setArchiveTarget(null);
      setFeedback({ type: 'error', text: getApiErrorMessage(err) });
    },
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
    <div className="dash-section">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">Animal Listings</h2>
          <p className="text-xs text-[var(--text-muted)]">Add, edit, update availability, and archive animals in your shelter.</p>
        </div>
        <Link to="/shelter/animals/add">
          <Button size="sm" variant="primary">
            <PlusCircle className="h-4 w-4 mr-1.5" /> Add Animal
          </Button>
        </Link>
      </div>

      {feedback && (
        <div className={`dash-alert-banner ${feedback.type === 'success' ? 'dash-alert-banner--success' : 'dash-alert-banner--danger'}`}>
          <span>{feedback.text}</span>
        </div>
      )}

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
        <EmptyState title="No animals found" description="Add a new animal listing or adjust your search filters." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Species / Breed</th>
                <th>Age / Sex</th>
                <th>Status</th>
                <th>Visibility</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((pet: any) => (
                <tr key={pet.id}>
                  <td className="font-bold">{pet.name}</td>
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
                    <StatusBadge status={pet.is_published ? 'public' : 'draft'} label={pet.is_published ? 'Published' : 'Draft'} />
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      <Link to={`/shelter/animals/${pet.id}/edit`}>
                        <Button size="sm" variant="outline">
                          Edit
                        </Button>
                      </Link>
                      <Button size="sm" variant="danger" onClick={() => setArchiveTarget(pet)}>
                        Archive
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!archiveTarget}
        title="Archive Animal Listing"
        message={`Archive ${archiveTarget?.name}? It will be hidden from public discovery while preserving all adoption history.`}
        confirmLabel="Archive"
        isLoading={archiveMutation.isPending}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => archiveTarget && archiveMutation.mutate(archiveTarget.id)}
      />
    </div>
  );
}

