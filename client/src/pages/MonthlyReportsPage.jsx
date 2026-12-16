import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  FileDown,
  FolderKanban,
  CheckCircle2,
  Clock,
  Briefcase,
  UploadCloud,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { reportsAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';

const MONTHS = [
  'All', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function MonthlyReportsPage() {
  const [year, setYear] = useState(new Date().getFullYear() || 2026);
  const [month, setMonth] = useState('All');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportsAPI.getMonthly({
        year,
        ...(month !== 'All' && { month }),
      });
      setReport(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load monthly reports');
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const exportPDF = () => {
    if (!report) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(`WorkSpace AI – Monthly Report (${month} ${year})`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated on ${new Date().toLocaleString()}`, 14, 25);

    const s = report.summary || {};
    autoTable(doc, {
      startY: 32,
      head: [['Metric', 'Count']],
      body: [
        ['Projects Created', String(s.projectsCreated ?? 0)],
        ['Completed Projects', String(s.completedProjects ?? 0)],
        ['Pending Projects', String(s.pendingProjects ?? 0)],
        ['In Progress Projects', String(s.inProgressProjects ?? 0)],
        ['Client Onboardings', String(s.clientOnboardings ?? 0)],
        ['Admin Uploads', String(s.adminUploads ?? 0)],
        ['User Activities', String(s.userActivities ?? 0)],
      ],
    });

    if (report.userStats?.length) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Team Member', 'Total Projects', 'Completed', 'In Progress', 'Pending']],
        body: report.userStats.map((u) => [
          u.name,
          String(u.total),
          String(u.completed),
          String(u.inProgress),
          String(u.pending),
        ]),
      });
    }

    if (report.projects?.length) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Project Name', 'Category', 'Month', 'Assigned To', 'Status']],
        body: report.projects.map((p) => [
          p.name,
          p.category,
          `${p.month} ${p.year}`,
          p.assignedTo?.name || 'Unassigned',
          p.status,
        ]),
      });
    }

    doc.save(`WorkSpaceAI-Report-${year}-${month}.pdf`);
    toast.success('PDF report downloaded');
  };

  const exportExcel = () => {
    if (!report) return;
    const wb = XLSX.utils.book_new();

    const s = report.summary || {};
    const summaryRows = [
      { Metric: 'Year', Value: year },
      { Metric: 'Month Filter', Value: month },
      { Metric: 'Projects Created', Value: s.projectsCreated ?? 0 },
      { Metric: 'Completed Projects', Value: s.completedProjects ?? 0 },
      { Metric: 'Pending Projects', Value: s.pendingProjects ?? 0 },
      { Metric: 'In Progress Projects', Value: s.inProgressProjects ?? 0 },
      { Metric: 'Client Onboardings', Value: s.clientOnboardings ?? 0 },
      { Metric: 'Admin Uploads', Value: s.adminUploads ?? 0 },
      { Metric: 'User Activities', Value: s.userActivities ?? 0 },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');

    const projRows = (report.projects || []).map((p) => ({
      Name: p.name,
      Category: p.category,
      Month: p.month,
      Year: p.year,
      AssignedTo: p.assignedTo?.name || 'Unassigned',
      Status: p.status,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(projRows), 'Projects');

    const userRows = (report.userStats || []).map((u) => ({
      User: u.name,
      Total: u.total,
      Completed: u.completed,
      InProgress: u.inProgress,
      Pending: u.pending,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(userRows), 'UserStats');

    const clientRows = (report.clients || []).map((c) => ({
      Company: c.companyName,
      Contact: c.contactPerson,
      Email: c.email,
      Status: c.status,
      Budget: c.budget,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(clientRows), 'Clients');

    XLSX.writeFile(wb, `WorkSpaceAI-Report-${year}-${month}.xlsx`);
    toast.success('Excel report downloaded');
  };

  const summary = report?.summary || {};
  const summaryCards = [
    { label: 'Projects Created', value: summary.projectsCreated ?? 0, icon: FolderKanban, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Completed Projects', value: summary.completedProjects ?? 0, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Pending Projects', value: summary.pendingProjects ?? 0, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'Client Onboardings', value: summary.clientOnboardings ?? 0, icon: Briefcase, color: 'text-purple-600 bg-purple-50' },
    { label: 'Admin Uploads', value: summary.adminUploads ?? 0, icon: UploadCloud, color: 'text-sky-600 bg-sky-50' },
    { label: 'User Activities', value: summary.userActivities ?? 0, icon: Activity, color: 'text-blue-600 bg-blue-50' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Monthly Reports &amp; Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track monthly output, client onboardings, uploads, and user-wise completion rates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-xl outline-none"
          >
            {[2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 text-sm font-medium bg-white border border-slate-200 rounded-xl outline-none"
          >
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m === 'All' ? 'All Months' : m}
              </option>
            ))}
          </select>

          <button
            onClick={exportPDF}
            disabled={loading || !report}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl transition disabled:opacity-50"
          >
            <FileDown className="w-4 h-4" />
            PDF
          </button>

          <button
            onClick={exportExcel}
            disabled={loading || !report}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-slate-200/80 p-4">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${c.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{c.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{c.label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Monthly Project Completion ({year})
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report?.monthlyChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="created" name="Created" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            User-Wise Project Statistics
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="py-2.5 pr-3">Team Member</th>
                  <th className="py-2.5 px-3">Total</th>
                  <th className="py-2.5 px-3">Completed</th>
                  <th className="py-2.5 px-3">In Progress</th>
                  <th className="py-2.5 pl-3">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(report?.userStats || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                      No user statistics for this period.
                    </td>
                  </tr>
                ) : (
                  report.userStats.map((u) => (
                    <tr key={u.userId}>
                      <td className="py-3 pr-3 font-medium text-slate-900">{u.name}</td>
                      <td className="py-3 px-3 font-semibold">{u.total}</td>
                      <td className="py-3 px-3 text-emerald-600 font-semibold">{u.completed}</td>
                      <td className="py-3 px-3 text-blue-600">{u.inProgress}</td>
                      <td className="py-3 pl-3 text-amber-600">{u.pending}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Detailed Records Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          Projects in Period ({report?.projects?.length || 0})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <th className="py-2.5 pr-4">Project</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Month / Year</th>
                <th className="py-2.5 px-4">Assigned To</th>
                <th className="py-2.5 pl-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(report?.projects || []).map((p) => (
                <tr key={p._id}>
                  <td className="py-3 pr-4 font-medium text-slate-900">{p.name}</td>
                  <td className="py-3 px-4 text-slate-600">{p.category}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {p.month} {p.year}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{p.assignedTo?.name || 'Unassigned'}</td>
                  <td className="py-3 pl-4">
                    <StatusBadge value={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
