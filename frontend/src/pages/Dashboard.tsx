import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import {
  Users,
  Building,
  Trophy,
  DollarSign,
  TrendingUp,
  Clock,
  Calendar,
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface KPI {
  totalLeads: number;
  totalCustomers: number;
  dealsWon: number;
  dealsLost: number;
  totalRevenue: number;
  leadConversionRate: number;
  weightedPipelineValue: number;
}

interface Trend {
  month: string;
  revenue: number;
}

interface PipelineDist {
  stage: string;
  value: number;
  count: number;
}

interface DashboardData {
  kpis: KPI;
  monthlySalesTrend: Trend[];
  pipelineDistribution: PipelineDist[];
  upcomingMeetings: any[];
  openTasks: any[];
  recentActivities: any[];
}

export const Dashboard: React.FC = () => {
  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const response = await api.get('/dashboard/stats');
      return response.data.data;
    },
    refetchInterval: 30000, // refresh stats every 30s
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse-subtle">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 ent-card"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 ent-card"></div>
          <div className="h-80 ent-card"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-72 ent-card lg:col-span-2"></div>
          <div className="h-72 ent-card"></div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-96 ent-card p-8">
        <p className="text-[#EF4444] font-semibold mb-2">Failed to load dashboard metrics.</p>
        <p className="text-sm text-[var(--text-soft)]">Verify your local database is running and refresh.</p>
      </div>
    );
  }

  const { kpis, monthlySalesTrend, pipelineDistribution, upcomingMeetings, openTasks, recentActivities } = data;

  // Chart 1: Monthly Sales Trend
  const trendLabels = monthlySalesTrend.map((t) => t.month);
  const trendValues = monthlySalesTrend.map((t) => t.revenue);

  const lineChartData = {
    labels: trendLabels.length ? trendLabels : ['No Data'],
    datasets: [
      {
        label: 'Revenue ($)',
        data: trendValues.length ? trendValues : [0],
        borderColor: '#2563EB', // Primary Blue
        backgroundColor: 'rgba(37, 99, 235, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0F172A',
        titleFont: { family: 'Inter', size: 13 },
        bodyFont: { family: 'Inter', size: 13 },
        padding: 12,
        cornerRadius: 8,
      }
    },
    scales: {
      y: { grid: { color: 'rgba(148, 163, 184, 0.1)' } },
      x: { grid: { display: false } },
    },
    animation: {
      duration: 300
    }
  };

  // Chart 2: Pipeline Stage Distribution
  const pipelineStages = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
  const pipelineValues = pipelineStages.map((stage) => {
    const matched = pipelineDistribution.find((p) => p.stage === stage);
    return matched ? matched.value : 0;
  });

  const barChartData = {
    labels: pipelineStages,
    datasets: [
      {
        label: 'Pipeline Value ($)',
        data: pipelineValues,
        backgroundColor: '#4F46E5', // Secondary Indigo
        borderColor: '#4338ca',
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0F172A',
        titleFont: { family: 'Inter', size: 13 },
        bodyFont: { family: 'Inter', size: 13 },
        padding: 12,
        cornerRadius: 8,
      }
    },
    scales: {
      y: { grid: { color: 'rgba(148, 163, 184, 0.1)' } },
      x: { grid: { display: false } },
    },
    animation: {
      duration: 300
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div>
        <h1 className="text-3xl font-bold text-[var(--text-main)]">
          Executive Workspace
        </h1>
        <p className="text-sm text-[var(--text-soft)] mt-1">Real-time performance metrics and pipeline statistics</p>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="ent-card p-5 flex items-center justify-between group">
          <div>
            <span className="text-xs font-bold text-[var(--text-soft)] uppercase tracking-wider">Total Leads</span>
            <h3 className="text-2xl font-bold mt-1 text-[var(--text-main)]">{kpis.totalLeads}</h3>
            <div className="flex items-center gap-1 text-[11px] text-[var(--color-status-success)] mt-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="font-medium">{kpis.leadConversionRate}% Conversion</span>
            </div>
          </div>
          <div className="w-12 h-12 bg-[#2563EB]/10 text-[#2563EB] rounded-xl flex items-center justify-center transition-transform group-hover:scale-110">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="ent-card p-5 flex items-center justify-between group">
          <div>
            <span className="text-xs font-bold text-[var(--text-soft)] uppercase tracking-wider">Customers</span>
            <h3 className="text-2xl font-bold mt-1 text-[var(--text-main)]">{kpis.totalCustomers}</h3>
            <p className="text-[11px] text-[var(--text-disabled)] mt-1 font-medium">Active Accounts</p>
          </div>
          <div className="w-12 h-12 bg-[#8B5CF6]/10 text-[#8B5CF6] rounded-xl flex items-center justify-center transition-transform group-hover:scale-110">
            <Building className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="ent-card p-5 flex items-center justify-between group">
          <div>
            <span className="text-xs font-bold text-[var(--text-soft)] uppercase tracking-wider">Deals Won</span>
            <h3 className="text-2xl font-bold mt-1 text-[var(--text-main)]">{kpis.dealsWon}</h3>
            <p className="text-[11px] text-[var(--color-status-error)] mt-1 font-medium">{kpis.dealsLost} deals lost</p>
          </div>
          <div className="w-12 h-12 bg-[#F97316]/10 text-[#F97316] rounded-xl flex items-center justify-center transition-transform group-hover:scale-110">
            <Trophy className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="ent-card p-5 flex items-center justify-between group">
          <div>
            <span className="text-xs font-bold text-[var(--text-soft)] uppercase tracking-wider">Closed Revenue</span>
            <h3 className="text-2xl font-bold mt-1 text-[var(--text-main)]">${kpis.totalRevenue.toLocaleString()}</h3>
            <p className="text-[11px] text-[var(--text-disabled)] mt-1 font-medium">
              Pipeline: ${Math.round(kpis.weightedPipelineValue).toLocaleString()}
            </p>
          </div>
          <div className="w-12 h-12 bg-[#22C55E]/10 text-[#22C55E] rounded-xl flex items-center justify-center transition-transform group-hover:scale-110">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 1 */}
        <div className="ent-card p-5">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xs font-bold text-[var(--text-main)] tracking-wider uppercase">Monthly Revenue Trend</h3>
          </div>
          <div className="h-64">
            <Line data={lineChartData} options={lineChartOptions} />
          </div>
        </div>

        {/* CHART 2 */}
        <div className="ent-card p-5">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xs font-bold text-[var(--text-main)] tracking-wider uppercase">Pipeline Distribution</h3>
          </div>
          <div className="h-64">
            <Bar data={barChartData} options={barChartOptions} />
          </div>
        </div>
      </div>

      {/* FOOTER METRICS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* RECENT ACTIVITIES */}
        <div className="ent-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-5 border-b border-[var(--border-subtle)] pb-4">
            <h3 className="text-xs font-bold text-[var(--text-main)] tracking-wider uppercase flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--text-soft)]" />
              Audit & Operations Logs
            </h3>
          </div>
          
          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
            {recentActivities.length === 0 ? (
              <p className="text-sm text-[var(--text-disabled)] text-center py-8">No activities recorded yet.</p>
            ) : (
              recentActivities.map((act) => (
                <div key={act._id} className="flex gap-3 text-xs border-b border-[var(--border-subtle)] pb-3 last:border-0 last:pb-0">
                  <div className="w-8 h-8 rounded-full bg-[var(--color-primary-500)]/10 text-[var(--color-primary-500)] flex items-center justify-center flex-shrink-0 font-bold uppercase text-[10px]">
                    {act.action.slice(0, 2)}
                  </div>
                  <div>
                    <p className="text-[var(--text-main)]">
                      <span className="font-semibold">{act.actorId?.name || 'System'}</span>{' '}
                      <span className="text-[var(--text-soft)]">{act.details}</span>
                    </p>
                    <span className="text-[10px] text-[var(--text-disabled)] mt-1.5 block font-medium">
                      {new Date(act.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* UPCOMING SCHEDULES / OPEN TASKS */}
        <div className="ent-card p-5">
          <div className="flex items-center justify-between mb-5 border-b border-[var(--border-subtle)] pb-4">
            <h3 className="text-xs font-bold text-[var(--text-main)] tracking-wider uppercase flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--text-soft)]" />
              Calendar & Tasks
            </h3>
          </div>
          
          <div className="space-y-6">
            {/* MEETINGS */}
            <div>
              <h4 className="text-[10px] font-bold text-[var(--text-soft)] uppercase mb-3 tracking-wider">Upcoming Meetings</h4>
              {upcomingMeetings.length === 0 ? (
                <p className="text-xs text-[var(--text-disabled)]">No upcoming meetings scheduled.</p>
              ) : (
                upcomingMeetings.map((meet) => (
                  <div key={meet._id} className="p-3 bg-[var(--app-bg)] border border-[var(--border-subtle)] rounded-xl mb-2 last:mb-0 text-xs hover:border-[var(--color-primary-500)]/50 transition">
                    <p className="font-semibold text-[var(--text-main)] truncate">{meet.title}</p>
                    <p className="text-[var(--text-soft)] text-[10px] mt-1 font-medium">
                      {new Date(meet.datetime).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* TASKS */}
            <div>
              <h4 className="text-[10px] font-bold text-[var(--text-soft)] uppercase mb-3 tracking-wider">Pending Tasks</h4>
              {openTasks.length === 0 ? (
                <p className="text-xs text-[var(--text-disabled)]">No pending tasks.</p>
              ) : (
                openTasks.map((t) => (
                  <div key={t._id} className="p-3 bg-[var(--app-bg)] border border-[var(--border-subtle)] rounded-xl mb-2 last:mb-0 text-xs flex items-center justify-between hover:border-[var(--color-primary-500)]/50 transition">
                    <span className="truncate pr-2 font-medium text-[var(--text-main)]">{t.title}</span>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      t.priority === 'High' ? 'bg-[#EF4444]/10 text-[#EF4444]' :
                      t.priority === 'Medium' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' : 'bg-[var(--text-disabled)]/10 text-[var(--text-soft)]'
                    }`}>
                      {t.priority}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
