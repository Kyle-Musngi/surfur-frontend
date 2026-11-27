import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PawPrint, Clock, CheckCircle2, Building2, History, AlertTriangle } from 'lucide-react';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatCard } from '../../../components/StatCard/StatCard';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { HorizontalBarChart } from '../../../components/SimpleCharts/SimpleCharts';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import { Button } from '../../../components/Button/Button';
import './Dashboard.css';

export function ShelterAdminDashboard() {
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
    return <ErrorMessage message={getApiErrorMessage(error, 'Failed to load shelter dashboard.')} />;
  }

  if (!data?.has_shelter) {
    return (
      <div className="dash-alert-banner dash-alert-banner--warning">
        <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">No Shelter Assigned</p>
          <p className="text-xs mt-1">
            Your Shelter Administrator account is not currently linked to an active shelter. Please contact the SurFur Platform Administrator to assign your shelter.
          </p>
        </div>
      </div>
    );
  }

  const isSuspended = data.verification_status === 'suspended';

  return (
    <div className="dash-section">
      {isSuspended && (
        <div className="dash-alert-banner dash-alert-banner--danger">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Shelter Suspended by Platform Administrator</p>
            <p className="text-xs mt-1">
              Your shelter is currently hidden from public discovery and new adoption applications are paused. All existing animal records and adoption history remain preserved.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-black">{data.shelter_name}</h2>
          <StatusBadge status={data.verification_status} />
          <StatusBadge status={data.is_public ? 'public' : 'draft'} label={data.is_public ? 'Published' : 'Unpublished'} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/shelter/animals">
            <Button size="sm" variant="outline">
              <PawPrint className="h-4 w-4 mr-1.5" /> View Animals Listings
            </Button>
          </Link>
          <Link to="/shelter/my-shelter">
            <Button size="sm" variant="outline">
              <Building2 className="h-4 w-4 mr-1.5" /> View My Shelter
            </Button>
          </Link>
          <Link to="/shelter/adoptions">
            <Button size="sm" variant="primary">
              Review Adoption Applications
            </Button>
          </Link>
          <Link to="/shelter/history">
            <Button size="sm" variant="outline">
              <History className="h-4 w-4 mr-1.5" /> View Adoption History
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Animals Listings"
          value={data.total_animals}
          subtitle={`${data.available_animals ?? 0} available (${data.available_dogs ?? 0} dogs · ${data.available_cats ?? 0} cats)`}
          icon={<PawPrint className="h-5 w-5" />}
          tone="pink"
        />
        <StatCard
          label="Pending Applications"
          value={data.pending_applications}
          subtitle={`${data.total_applications ?? 0} total received`}
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Approved Applications"
          value={data.approved_applications}
          subtitle={`${data.rejected_applications ?? 0} rejected/declined`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Completed Adoptions"
          value={data.completed_adoptions}
          subtitle={`${data.adopted_animals ?? 0} adopted animals`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <HorizontalBarChart title="Animal Species Distribution" items={data.species_distribution || []} tone="pink" />
        <HorizontalBarChart
          title="Application Status Breakdown"
          items={(data.application_status_distribution || []).map((i: any) => ({
            label: i.status,
            value: i.count,
          }))}
          tone="green"
        />
      </div>
    </div>
  );
}

