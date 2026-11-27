import { useParams } from 'react-router-dom';
import { AdminShelterForm } from '../RegisterShelter/RegisterShelter';
import './EditShelter.css';

export function EditShelter() {
  const { id } = useParams<{ id: string }>();
  return <AdminShelterForm mode="edit" shelterId={id} />;
}

