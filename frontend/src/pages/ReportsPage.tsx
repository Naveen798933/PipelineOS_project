import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { Bar, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Download, FileText, Printer, BarChart3, TrendingUp, CheckCircle } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

interface AnalyticsData {
  salesByRep: { repName: string; totalSales: number; dealsCount: number }[];
  leadsBySource: { source: string; count: number }[];
  stageConversions: { _id: string; count: number; totalValue: number }[];
}

export const ReportsPage: React.FC = () => {

  const { data, isLoading, isError } = useQuery<AnalyticsData>({
    queryKey: ['reportAnalytics'],
    queryFn: async () => {
      const response = await api.get('/reports/analytics');
      return response.data.data;
    },
  });

  const handleExportCSV = async (type: 'leads' | 'customers' | 'deals') => {
    try {
      const response = await api.get(`/reports/export?type=${type}`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `pipelineos_${type}_export.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error(`Failed to export ${type}:`, error);
    }
  };

  const handlePrintPDF = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse-subtle">
        <div className="h-20 ent-card"></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 ent-card"></div>
          <div className="h-80 ent-card"></div>
        </div>
        <div className="h-64 ent-card"></div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-96 ent-card p-8">
        <p className="text-[#EF4444] font-semibold mb-2">Failed to load analytics summaries.</p>
        <p className="text-sm text-[var(--text-soft)]">Verify your local server is online and refresh.</p>
      </div>
    );
  }

  const { salesByRep, leadsBySource, stageConversions } = data;

  // Chart 1: Sales By Representative
  const repLabels = salesByRep.map((r) => r.repName);
  const repSales = salesByRep.map((r) => r.totalSales);

  const salesRepChartData = {
    labels: repLabels.length ? repLabels : ['No Data'],
    datasets: [
      {
        label: 'Total Sales ($)',
        data: repSales.length ? repSales : [0],
        backgroundColor: '#2563EB', // Primary Blue
        borderColor: '#1D4ED8',
        borderWidth: 1,
        borderRadius: 6,
      },
    ],
  };

  // Chart 2: Leads By Source
  const sourceLabels = leadsBySource.map((s) => s.source);
  const sourceCounts = leadsBySource.map((s) => s.count);

  const leadsSourceChartData = {
    labels: sourceLabels.length ? sourceLabels : ['No Data'],
    datasets: [
      {
        data: sourceCounts.length ? sourceCounts : [0],
        backgroundColor: [
          '#2563EB',  // Primary Blue
          '#4F46E5',  // Indigo
          '#06B6D4',  // Cyan
          '#8B5CF6',  // Violet
          '#22C55E',  // Success
        ],
        borderWidth: 2,
        borderColor: 'var(--card-bg)'
      },
    ],
  };

  const chartOptions = {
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
    animation: { duration: 300 }
  };

  const pieChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { 
      legend: { position: 'bottom' as const, labels: { font: { family: 'Inter' } } },
      tooltip: {
        backgroundColor: '#0F172A',
        titleFont: { family: 'Inter', size: 13 },
        bodyFont: { family: 'Inter', size: 13 },
        padding: 12,
        cornerRadius: 8,
      }
    },
    animation: { duration: 300 }
  };

  return (
    <div className="space-y-6 print:p-8 print:space-y-8">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:border-b print:pb-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-main)]">
            Executive Analytics & Reports
          </h1>
          <p className="text-sm text-[var(--text-soft)] mt-1">Audit organizational outputs, revenue distribution and exports</p>
        </div>

        <div className="flex items-center gap-3 print:hidden">
          <button
            onClick={handlePrintPDF}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--text-main)] text-[var(--card-bg)] rounded-xl text-sm font-semibold shadow-sm transition-transform hover:scale-105 active:scale-95"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* EXPORTS CARD SECTION (HIDDEN IN PRINT) */}
      <div className="ent-card p-6 print:hidden">
        <h3 className="text-xs font-bold text-[var(--text-main)] tracking-wider uppercase mb-5 flex items-center gap-2 border-b border-[var(--border-subtle)] pb-4">
          <Download className="w-4 h-4 text-[var(--text-soft)]" />
          Raw Database Collections Exports
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
          <button
            onClick={() => handleExportCSV('leads')}
            className="flex flex-col items-center justify-center p-5 border border-[var(--border-subtle)] hover:border-[var(--color-primary-500)] bg-[var(--app-bg)] rounded-xl text-center transition cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-full bg-[var(--color-primary-500)]/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <FileText className="w-6 h-6 text-[var(--color-primary-500)]" />
            </div>
            <span className="font-semibold text-sm text-[var(--text-main)]">Leads Directory</span>
            <span className="text-xs text-[var(--text-soft)] mt-1">Download CSV</span>
          </button>

          <button
            onClick={() => handleExportCSV('customers')}
            className="flex flex-col items-center justify-center p-5 border border-[var(--border-subtle)] hover:border-[#8B5CF6] bg-[var(--app-bg)] rounded-xl text-center transition cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-full bg-[#8B5CF6]/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <FileText className="w-6 h-6 text-[#8B5CF6]" />
            </div>
            <span className="font-semibold text-sm text-[var(--text-main)]">Customers Accounts</span>
            <span className="text-xs text-[var(--text-soft)] mt-1">Download CSV</span>
          </button>

          <button
            onClick={() => handleExportCSV('deals')}
            className="flex flex-col items-center justify-center p-5 border border-[var(--border-subtle)] hover:border-[#F97316] bg-[var(--app-bg)] rounded-xl text-center transition cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-full bg-[#F97316]/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <FileText className="w-6 h-6 text-[#F97316]" />
            </div>
            <span className="font-semibold text-sm text-[var(--text-main)]">Opportunities Pipeline</span>
            <span className="text-xs text-[var(--text-soft)] mt-1">Download CSV</span>
          </button>
        </div>
      </div>

      {/* CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 1 */}
        <div className="ent-card p-6 print:border print:bg-white print:text-black">
          <h3 className="text-xs font-bold text-[var(--text-main)] tracking-wider uppercase mb-5 flex items-center gap-1.5 border-b border-[var(--border-subtle)] pb-4">
            <BarChart3 className="w-4 h-4 text-[var(--text-soft)]" />
            Sales Performance by Representative
          </h3>
          <div className="h-64 mt-2">
            <Bar data={salesRepChartData} options={{...chartOptions, scales: { x: { grid: { display: false } }, y: { grid: { color: 'rgba(148, 163, 184, 0.1)' } } }}} />
          </div>
        </div>

        {/* CHART 2 */}
        <div className="ent-card p-6 flex flex-col justify-between print:border print:bg-white print:text-black">
          <h3 className="text-xs font-bold text-[var(--text-main)] tracking-wider uppercase mb-5 flex items-center gap-1.5 border-b border-[var(--border-subtle)] pb-4">
            <TrendingUp className="w-4 h-4 text-[var(--text-soft)]" />
            Acquisition Sources Distribution
          </h3>
          <div className="h-64 mx-auto w-full max-w-[300px] mt-2">
            <Pie data={leadsSourceChartData} options={pieChartOptions} />
          </div>
        </div>
      </div>

      {/* TABLE: CONVERSION RATIOS */}
      <div className="ent-card p-0 overflow-hidden print:border print:bg-white print:text-black">
        <div className="p-6 border-b border-[var(--border-subtle)]">
          <h3 className="text-xs font-bold text-[var(--text-main)] tracking-wider uppercase flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-[var(--text-soft)]" />
            Pipeline Stage Volume Summaries
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--app-bg)] border-b border-[var(--border-subtle)] text-[var(--text-soft)] text-[10px] font-bold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Stage</th>
                <th className="px-6 py-4">Deals Count</th>
                <th className="px-6 py-4 text-right">Aggregate Opportunity Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {stageConversions.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-center py-8 text-[var(--text-disabled)] text-xs">
                    No pipeline deals data available.
                  </td>
                </tr>
              ) : (
                stageConversions.map((stage) => (
                  <tr key={stage._id} className="hover:bg-[var(--app-bg)] transition">
                    <td className="px-6 py-4 font-semibold text-[var(--text-main)]">{stage._id}</td>
                    <td className="px-6 py-4 font-medium text-[var(--text-soft)]">{stage.count}</td>
                    <td className="px-6 py-4 text-right font-bold text-[var(--color-primary-500)]">
                      ${stage.totalValue.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
