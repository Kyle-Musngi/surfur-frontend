import { useQuery } from '@tanstack/react-query';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatCard } from '../../../components/StatCard/StatCard';
import { HorizontalBarChart } from '../../../components/SimpleCharts/SimpleCharts';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './Statistics.css';

export function ShelterStatistics() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['my-shelter-stats'],
    queryFn: () => shelterAdminService.getMyShelterStats(),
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

  if (!data?.has_shelter) {
    return (
      <div className="dash-alert-banner dash-alert-banner--warning">
        <span>No shelter assigned to your account.</span>
      </div>
    );
  }

  return (
    <div className="dash-section">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Animals" value={data.total_animals} tone="pink" />
        <StatCard label="Available" value={data.available_animals} subtitle={`${data.available_dogs ?? 0} dogs · ${data.available_cats ?? 0} cats`} tone="green" />
        <StatCard label="Adopted" value={data.adopted_animals} tone="blue" />
        <StatCard label="Completed Adoptions" value={data.completed_adoptions} tone="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <HorizontalBarChart title="Animal Species Distribution" items={data.species_distribution || []} tone="pink" />
        <HorizontalBarChart
          title="Application Status Distribution"
          items={(data.application_status_distribution || []).map((i: any) => ({ label: i.status, value: i.count }))}
          tone="green"
        />
      </div>
    </div>
  );
}

