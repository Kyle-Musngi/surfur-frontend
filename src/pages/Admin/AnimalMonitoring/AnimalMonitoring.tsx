import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye, Search } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { EmptyState } from '../../../components/EmptyState/EmptyState';
import { formatDate } from '../../../utils/formatters';
import './AnimalMonitoring.css';

export function AnimalMonitoring() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [species, setSpecies] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [shelterId, setShelterId] = useState(searchParams.get('shelter') || '');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: sheltersData } = useQuery({
    queryKey: ['admin-shelters-filter'],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-animals-monitoring', search, species, statusFilter, shelterId, page],
    queryFn: () =>
      adminService.listAnimals({
        search: search || undefined,
        species: species || undefined,
        adoption_status: statusFilter || undefined,
        shelter: shelterId || undefined,
        page,
      }),
  });

  const { data: detailData } = useQuery({
    queryKey: ['admin-animal-detail', selectedId],
    queryFn: () => adminService.getAnimal(selectedId!),
    enabled: !!selectedId,
  });

  const animals = data?.results || [];
  const shelters = sheltersData?.results || [];
  const totalCount = data?.count || 0;

  return (
    <div className="dash-section">
      <div className="dash-alert-banner dash-alert-banner--warning">
        <Eye className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          <strong>Read-Only Monitoring:</strong> Platform Administrators can monitor animal listings across all shelters. Individual animal management is restricted to each shelter&apos;s authorized Shelter Administrator.
        </span>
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
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : animals.length === 0 ? (
        <EmptyState title="No animal listings found" description="Try clearing or adjusting your filters." />
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Animal</th>
                <th>Species / Breed</th>
                <th>Shelter</th>
                <th>Status</th>
                <th>Visibility</th>
                <th>Listed</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {animals.map((pet: any) => (
                <tr key={pet.id}>
                  <td className="font-bold">{pet.name}</td>
                  <td>
                    <span className="capitalize">{pet.species}</span>
                    {pet.breed ? ` · ${pet.breed}` : ''}
                  </td>
                  <td>{pet.shelter_name || '—'}</td>
                  <td>
                    <StatusBadge status={pet.adoption_status} />
                  </td>
                  <td>
                    <StatusBadge
                      status={pet.is_archived ? 'archived' : pet.is_published ? 'public' : 'draft'}
                      label={pet.is_archived ? 'Archived' : pet.is_published ? 'Published' : 'Unpublished'}
                    />
                  </td>
                  <td className="text-[11px] text-[var(--text-muted)]">{formatDate(pet.created_at)}</td>
                  <td>
                    <Button size="sm" variant="outline" onClick={() => setSelectedId(pet.id)}>
                      Inspect
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalCount > 15 && (
        <div className="dash-pagination">
          <span>
            Page {page} ({totalCount} total listings)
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
        <div className="dash-panel space-y-3">
          <div className="dash-panel__header">
            <h3 className="dash-panel__title">Animal Details (Read-Only): {detailData.name}</h3>
            <Button size="sm" variant="outline" onClick={() => setSelectedId(null)}>
              Close
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <p><strong>Shelter:</strong> {detailData.shelter_name}</p>
              <p><strong>Species / Breed:</strong> {detailData.species} · {detailData.breed || 'Mixed / Native'}</p>
              <p><strong>Sex / Size / Age:</strong> {detailData.sex} · {detailData.size} · {detailData.age_category}</p>
              <p><strong>Health:</strong> Vaccinated: {detailData.is_vaccinated ? 'Yes' : 'No'} · Sterilized: {detailData.is_sterilized ? 'Yes' : 'No'}</p>
              <p><strong>Description:</strong> {detailData.description || '—'}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(detailData.images || []).length === 0 ? (
                <p className="text-[var(--text-muted)]">No photos uploaded.</p>
              ) : (
                detailData.images.map((img: any) => (
                  <img
                    key={img.id}
                    src={img.image_url}
                    alt={detailData.name}
                    className="h-24 w-24 object-cover rounded-xl border border-[var(--border-color)]"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

