import { AdministrativeAlerts } from '../../../components/Complaints/AdministrativeAlerts';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  Users,
  PawPrint,
  FileCheck2,
  AlertTriangle,
  PlusSquare,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatCard } from '../../../components/StatCard/StatCard';
import { RecentSystemActivity } from '../../../components/RecentSystemActivity/RecentSystemActivity';
import { HorizontalBarChart } from '../../../components/SimpleCharts/SimpleCharts';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './Dashboard.css';

export function AdminDashboard() {
  const [days, setDays] = useState(180);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-dashboard', days],
    queryFn: () => adminService.getDashboard(days),
  });

  if (isLoading) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <ErrorMessage message={getApiErrorMessage(error, 'Failed to load platform dashboard.')} />
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-[#D4FFC6] text-[#352633] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const recentActivity = Array.isArray(data?.recent_activity) ? data.recent_activity : [];

  return (
    <div className="dash-section">
      <AdministrativeAlerts />
      {/* Quick Actions */}
      <div className="admin-quick-actions">
        <Link to="/admin/shelters/register" className="admin-quick-btn">
          <PlusSquare className="h-4 w-4 text-[#F4435A]" />
          <span>Register Shelter</span>
        </Link>
        <Link to="/admin/animals/add" className="admin-quick-btn">
          <PlusSquare className="h-4 w-4 text-[#10B981]" />
          <span>Add Animal</span>
        </Link>
        <Link to="/admin/animals" className="admin-quick-btn">
          <PawPrint className="h-4 w-4 text-[#F59E0B]" />
          <span>Manage Animals</span>
        </Link>
        <Link to="/admin/adoptions" className="admin-quick-btn">
          <FileCheck2 className="h-4 w-4 text-[#EC4899]" />
          <span>Monitor Adoptions</span>
        </Link>
        <Link to="/admin/shelters" className="admin-quick-btn">
          <Building2 className="h-4 w-4 text-[#3B82F6]" />
          <span>Manage Shelters</span>
        </Link>
        <Link to="/admin/stray-reports" className="admin-quick-btn">
          <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
          <span>Review Stray Reports</span>
        </Link>
      </div>

      {/* Date Range Filter */}
      <div className="flex justify-end">
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="dash-select"
          aria-label="Chart date range"
        >
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={180}>Last 6 months</option>
          <option value={365}>Last 12 months</option>
        </select>
      </div>

      {/* Core Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Registered Shelters"
          value={stats.total_shelters}
          subtitle={`${stats.active_shelters ?? '—'} active · ${stats.verified_shelters ?? '—'} verified`}
          icon={<Building2 className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Suspended / Unpublished"
          value={stats.suspended_shelters}
          subtitle={`${stats.unpublished_shelters ?? '—'} unpublished shelters`}
          icon={<ShieldAlert className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Registered Users"
          value={stats.total_users}
          subtitle={`${stats.shelter_admins ?? '—'} shelter admins · ${stats.adopters ?? '—'} adopters`}
          icon={<Users className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Animals Listings"
          value={stats.total_animals}
          subtitle={`${stats.available_dogs ?? '—'} dogs · ${stats.available_cats ?? '—'} cats available`}
          icon={<PawPrint className="h-5 w-5" />}
          tone="pink"
        />
        <StatCard
          label="Adoption Applications"
          value={stats.total_adoptions}
          subtitle={`${stats.pending_adoptions ?? '—'} pending · ${stats.approved_adoptions ?? '—'} approved`}
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Completed Adoptions"
          value={stats.completed_adoptions}
          subtitle="Finalized by shelter admins"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Pending Stray Reports"
          value={stats.pending_stray_reports}
          subtitle={`${stats.total_stray_reports ?? '—'} total reports`}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="pink"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <HorizontalBarChart
          title="Dog & Cat Distribution"
          items={charts.species_distribution || []}
          tone="pink"
        />
        <HorizontalBarChart
          title="Adoption Application Status Distribution"
          items={(charts.adoption_status_distribution || []).map((i: any) => ({
            label: i.status,
            value: i.count,
          }))}
          tone="green"
        />
        <HorizontalBarChart
          title="Adoption Application Trends (Monthly)"
          items={(charts.adoption_trends || []).map((i: any) => ({
            label: i.month,
            value: i.count,
          }))}
          tone="pink"
        />
        <HorizontalBarChart
          title="Top Shelter Activity (Applications)"
          items={(charts.shelter_activity || []).map((s: any) => ({
            label: `${s.name} (${s.animals_count} pets)`,
            value: s.applications_count,
          }))}
          tone="green"
        />
      </div>

      {/* Recent System Activity */}
      <RecentSystemActivity activities={recentActivity} limit={5} />
    </div>
  );
}

