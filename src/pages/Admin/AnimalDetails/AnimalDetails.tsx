import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3 } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { AnimalProfile } from '../../../components/AnimalProfile/AnimalProfile';
import { BackButton } from '../../../components/BackButton/BackButton';
import { Button } from '../../../components/Button/Button';
import { ConfirmDialog } from '../../../components/ConfirmDialog/ConfirmDialog';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { Spinner } from '../../../components/Spinner/Spinner';

export function AdminAnimalDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const back = typeof state?.returnTo === 'string' && /^\/admin\/animals(?:\?|$)/.test(state.returnTo) ? state.returnTo : '/admin/animals';
  const [confirmArchive, setConfirmArchive] = useState(false);
  const client = useQueryClient();
  const { data: pet, isLoading, error } = useQuery({ queryKey: ['admin-animal-detail', id], queryFn: () => adminService.getAnimal(id!), enabled: !!id });
  const archive = useMutation({ mutationFn: () => adminService.archiveAnimal(id!), onSuccess: () => {
    setConfirmArchive(false);
    client.invalidateQueries({ queryKey: ['admin-animal-detail', id] });
    client.invalidateQueries({ queryKey: ['admin-animals-mgmt'] });
    client.invalidateQueries({ queryKey: ['admin-dashboard'] });
  } });
  return <div className="dash-section">
    <div><BackButton label="Back to Animals Management" to={back} /></div>
    {isLoading ? <Spinner size="lg" /> : error || !pet ? <ErrorMessage message={getApiErrorMessage(error, 'Animal not found.')} /> : <>
      {archive.isError && <ErrorMessage message={getApiErrorMessage(archive.error)} />}
      <AnimalProfile pet={pet} actions={<>
        <Link to={`/admin/animals/${pet.id}/edit`} className="surfur-back-btn"><Edit3 size={18} /> Edit Animal &amp; Photos</Link>
        {!pet.is_archived && <Button variant="danger" onClick={() => setConfirmArchive(true)}>Archive Animal</Button>}
      </>} />
      <ConfirmDialog open={confirmArchive} title="Archive Animal Listing" message={`Archive "${pet.name}"? This hides the listing while preserving adoption history.`}
        confirmLabel="Archive Animal" variant="danger" isLoading={archive.isPending} onConfirm={() => archive.mutate()} onCancel={() => setConfirmArchive(false)} />
    </>}
  </div>;
}
