import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Edit3, Eye, PawPrint, PlusCircle, Search } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { ConfirmDialog } from '../../../components/ConfirmDialog/ConfirmDialog';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import { StatCard } from '../../../components/StatCard/StatCard';
import { formatDate } from '../../../utils/formatters';
import { getPetPrimaryImageUrl, resolveMediaUrl } from '../../../utils/media';
import { DEFAULT_PET_IMAGE } from '../../../utils/constants';
import './AnimalManagement.css';

export function AdminAnimalManagement() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [species, setSpecies] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [archivedFilter, setArchivedFilter] = useState('false');
  const [shelterId, setShelterId] = useState(searchParams.get('shelter') || '');
  const [ordering, setOrdering] = useState('-created_at');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<any | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: sheltersData } = useQuery({
    queryKey: ['admin-shelters-filter'],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-animals-mgmt', search, species, statusFilter, archivedFilter, shelterId, ordering, page],
    queryFn: () =>
      adminService.listAnimals({
        search: search || undefined,
        species: species || undefined,
        adoption_status: statusFilter || undefined,
        is_archived: archivedFilter || undefined,
        shelter: shelterId || undefined,
        ordering,
        page,
      }),
  });

  const { data: detailData } = useQuery({
    queryKey: ['admin-animal-detail', selectedId],
    queryFn: () => adminService.getAnimal(selectedId!),
    enabled: !!selectedId,
  });

  const archiveMutation = useMutation({
    mutationFn: (petId: string) => adminService.archiveAnimal(petId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-animals-mgmt'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setArchiveTarget(null);
      setFeedback({ type: 'success', text: 'Animal listing archived safely (adoption history preserved).' });
    },
    onError: (err) => {
      setArchiveTarget(null);
      setFeedback({ type: 'error', text: getApiErrorMessage(err) });
    },
  });

  const animals = data?.results || [];
  const summary = data?.summary || {};
  const shelters = sheltersData?.results || [];
  const totalCount = data?.count || 0;

  return (
    <div className="dash-section">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">Centralized Animal Management</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Create, edit, upload photographs, assign shelters, and archive animal listings across all registered shelters.
          </p>
        </div>
        <Link to="/admin/animals/add">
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

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard label="Total Active" value={summary.total ?? 0} icon={<PawPrint className="h-4 w-4" />} tone="pink" />
        <StatCard label="Available" value={summary.available ?? 0} icon={<PawPrint className="h-4 w-4" />} tone="green" />
        <StatCard label="Pending Adoption" value={summary.pending ?? 0} icon={<PawPrint className="h-4 w-4" />} tone="amber" />
        <StatCard label="Adopted" value={summary.adopted ?? 0} icon={<PawPrint className="h-4 w-4" />} tone="blue" />
        <StatCard label="Archived" value={summary.archived ?? 0} icon={<Archive className="h-4 w-4" />} tone="blue" />
      </div>

      <div className="dash-toolbar">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search animal name, breed, shelter..."
            className="dash-input dash-input--with-icon w-full"
          />
        </div>
        <select
          value={shelterId}
          onChange={(e) => {
            setShelterId(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Shelters</option>
          {shelters.map((s: any) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={species}
          onChange={(e) => {
            setSpecies(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Species</option>
          <option value="dog">Dogs</option>
          <option value="cat">Cats</option>
          <option value="other">Other</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="pending">Adoption Pending</option>
          <option value="adopted">Adopted</option>
          <option value="hold">On Hold</option>
          <option value="unavailable">Unavailable</option>
        </select>
        <select
          value={archivedFilter}
          onChange={(e) => {
            setArchivedFilter(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="false">Active Only</option>
          <option value="true">Archived Only</option>
          <option value="">All Records</option>
        </select>
        <select
          value={ordering}
          onChange={(e) => {
            setOrdering(e.target.value);
            setPage(1);
          }}
          className="dash-select"
        >
          <option value="-created_at">Newest First</option>
          <option value="created_at">Oldest First</option>
          <option value="name">Name (A-Z)</option>
          <option value="-name">Name (Z-A)</option>
        </select>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : animals.length === 0 ? (
        <EmptyState title="No animal listings found" description="Add a new animal or adjust your search filters." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Animal</th>
                <th>Species / Breed</th>
                <th>Age / Sex</th>
                <th>Assigned Shelter</th>
                <th>Availability</th>
                <th>Date Added</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {animals.map((pet: any) => {
                const imgUrl = getPetPrimaryImageUrl(pet) || DEFAULT_PET_IMAGE;
                return (
                  <tr key={pet.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <img
                          src={imgUrl}
                          alt={pet.name}
                          className="h-10 w-10 rounded-lg object-cover border border-[var(--border-color)] shrink-0"
                        />
                        <div>
                          <div className="font-bold">{pet.name}</div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {pet.is_archived ? 'Archived' : pet.is_published ? 'Published' : 'Draft'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="capitalize">{pet.species}</span>
                      {pet.breed ? ` · ${pet.breed}` : ''}
                    </td>
                    <td className="capitalize">
                      {pet.age_category} · {pet.sex}
                    </td>
                    <td>{pet.shelter_name || '—'}</td>
                    <td>
                      <StatusBadge status={pet.adoption_status} />
                    </td>
                    <td>{formatDate(pet.created_at)}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => setSelectedId(pet.id)}>
                          <Eye className="h-3.5 w-3.5 mr-1" /> View
                        </Button>
                        <Link to={`/admin/animals/${pet.id}/edit`}>
                          <Button size="sm" variant="outline">
                            <Edit3 className="h-3.5 w-3.5 mr-1" /> Edit
                          </Button>
                        </Link>
                        {!pet.is_archived && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setArchiveTarget(pet)}
                          >
                            Archive
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalCount > 20 && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">
            Showing page {page} ({totalCount} total listings)
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button size="sm" variant="outline" disabled={!data?.next} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      {selectedId && detailData && (
        <div className="dash-modal-backdrop" role="dialog" aria-modal="true">
          <div className="dash-modal max-w-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">{detailData.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-xs font-bold text-[var(--text-muted)] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div><span className="text-[var(--text-muted)]">Shelter:</span> {detailData.shelter_name}</div>
              <div><span className="text-[var(--text-muted)]">Species:</span> <span className="capitalize">{detailData.species}</span></div>
              <div><span className="text-[var(--text-muted)]">Breed:</span> {detailData.breed || '—'}</div>
              <div><span className="text-[var(--text-muted)]">Status:</span> <StatusBadge status={detailData.adoption_status} /></div>
              <div><span className="text-[var(--text-muted)]">Age / Sex:</span> <span className="capitalize">{detailData.age_category} · {detailData.sex}</span></div>
              <div><span className="text-[var(--text-muted)]">Health:</span> {detailData.is_vaccinated ? 'Vaccinated' : 'Unvaccinated'} · {detailData.is_sterilized ? 'Spayed/Neutered' : 'Intact'}</div>
            </div>
            {Array.isArray(detailData.images) && detailData.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {detailData.images.map((img: any) => (
                  <img
                    key={img.id}
                    src={resolveMediaUrl(img.image_url) || DEFAULT_PET_IMAGE}
                    alt={detailData.name}
                    className="h-16 w-16 rounded-xl object-cover border border-[var(--border-color)]"
                  />
                ))}
              </div>
            )}
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">{detailData.description}</p>
            <div className="flex justify-end gap-2">
              <Link to={`/admin/animals/${detailData.id}/edit`}>
                <Button size="sm" variant="primary">Edit Animal & Photos</Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!archiveTarget}
        title="Archive Animal Listing"
        message={`Archive "${archiveTarget?.name}"? The listing will be hidden from public view while preserving all historical adoption records.`}
        confirmLabel="Archive Animal"
        variant="danger"
        isLoading={archiveMutation.isPending}
        onConfirm={() => archiveTarget && archiveMutation.mutate(archiveTarget.id)}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
