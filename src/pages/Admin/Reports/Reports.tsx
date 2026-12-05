import { ComplaintStatistics } from '../../Complaints/Complaints';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { StatCard } from '../../../components/StatCard/StatCard';
import { StatusBadge } from '../../../components/StatusBadge/StatusBadge';
import { HorizontalBarChart } from '../../../components/SimpleCharts/SimpleCharts';
import { Button } from '../../../components/Button/Button';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './Reports.css';

export function AdminReports() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [shelterId, setShelterId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [exporting, setExporting] = useState(false);

  const { data: sheltersData } = useQuery({
    queryKey: ['admin-shelters-filter'],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-reports', dateFrom, dateTo, shelterId, statusFilter],
    queryFn: () =>
      adminService.getReports({
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        shelter: shelterId || undefined,
        status: statusFilter || undefined,
      }),
  });

  const shelters = sheltersData?.results || [];
  const charts = data?.charts || {};
  const comparison = Array.isArray(data?.shelter_comparison) ? data.shelter_comparison : [];

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await adminService.exportReportsCsv({
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        shelter: shelterId || undefined,
        status: statusFilter || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'surfur-platform-report.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="dash-section"><section><h2>Private complaint statistics</h2><ComplaintStatistics /></section>
      <div className="dash-toolbar justify-between">
        <div className="flex flex-wrap gap-2.5 items-center">
          <select value={shelterId} onChange={(e) => setShelterId(e.target.value)} className="dash-select">
            <option value="">All Shelters</option>
            {shelters.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="dash-select">
            <option value="">All Stray Report Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="assigned">Assigned</option>
            <option value="rescue_in_progress">Rescue in Progress</option>
            <option value="rescued">Successfully Rescued</option>
            <option value="resolved">Resolved</option>
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="dash-input" aria-label="From date" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="dash-input" aria-label="To date" />
        </div>
        <Button size="sm" variant="outline" isLoading={exporting} onClick={handleExportCsv}>
          <Download className="h-4 w-4 mr-1.5" /> Export CSV
        </Button>
      </div>

      {isLoading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <ErrorMessage message={getApiErrorMessage(error)} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              label="Shelters"
              value={data?.shelters?.total}
              subtitle={`${data?.shelters?.verified ?? 0} verified · ${data?.shelters?.suspended ?? 0} suspended`}
              tone="green"
            />
            <StatCard
              label="Animals"
              value={data?.animals?.total}
              subtitle={`${data?.animals?.available ?? 0} available · ${data?.animals?.adopted ?? 0} adopted`}
              tone="pink"
            />
            <StatCard
              label="Adoptions"
              value={data?.adoptions?.total}
              subtitle={`${data?.adoptions?.completed ?? 0} completed (${data?.adoptions?.completion_rate ?? 0}%)`}
              tone="blue"
            />
            <StatCard
              label="Users"
              value={data?.users?.total}
              subtitle={`${data?.users?.active ?? 0} active · ${data?.users?.shelter_admins ?? 0} shelter admins`}
              tone="amber"
            />
            <StatCard
              label="Stray Reports"
              value={data?.stray_reports?.total}
              subtitle={`${data?.stray_reports?.registered_reports ?? 0} registered · ${data?.stray_reports?.guest_reports ?? 0} guest · ${data?.stray_reports?.rescued ?? 0} rescued`}
              tone="pink"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <HorizontalBarChart
              title="Animal Type Distribution"
              items={[
                { label: 'Dogs', value: data?.animals?.dogs || 0 },
                { label: 'Cats', value: data?.animals?.cats || 0 },
              ]}
              tone="pink"
            />
            <HorizontalBarChart
              title="Adoption Status Distribution"
              items={[
                { label: 'Pending', value: data?.adoptions?.pending || 0 },
                { label: 'Approved', value: data?.adoptions?.approved || 0 },
                { label: 'Completed', value: data?.adoptions?.completed || 0 },
                { label: 'Rejected / Declined', value: data?.adoptions?.rejected || 0 },
              ]}
              tone="green"
            />
            <HorizontalBarChart
              title="Monthly Adoption Applications"
              items={charts.monthly_adoptions || []}
              tone="pink"
            />
            <HorizontalBarChart
              title="Monthly Completed Adoptions"
              items={charts.monthly_completed_adoptions || []}
              tone="green"
            />
            <HorizontalBarChart
              title="Stray Report Status Distribution"
              items={charts.stray_status_distribution || []}
              tone="pink"
            />
            <HorizontalBarChart
              title="Monthly Successful Rescues"
              items={charts.monthly_rescues || []}
              tone="green"
            />
            <HorizontalBarChart
              title="Stray Reports by Location"
              items={charts.stray_by_location || []}
              tone="pink"
            />
            <HorizontalBarChart
              title="Monthly Shelter Registrations"
              items={charts.monthly_shelters || []}
              tone="green"
            />
          </div>

          <div className="dash-panel space-y-3">
            <h2 className="dash-panel__title">Shelter Activity Comparison (Platform-Wide)</h2>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Shelter</th>
                    <th>Verification</th>
                    <th>Animals</th>
                    <th>Applications</th>
                    <th>Completed Adoptions</th>
                    <th>Assigned Stray Reports</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-[var(--text-muted)] py-6">
                        No shelter activity matches the selected filters.
                      </td>
                    </tr>
                  ) : (
                    comparison.map((s: any) => (
                      <tr key={s.id}>
                        <td className="font-bold">{s.name}</td>
                        <td>
                          <StatusBadge status={s.verification_status} />
                        </td>
                        <td>{s.animals_count}</td>
                        <td>{s.adoptions_count}</td>
                        <td className="font-bold">{s.completed_count}</td>
                        <td>{s.assigned_reports_count}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
