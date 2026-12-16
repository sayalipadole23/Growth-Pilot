import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Activity,
  CheckCircle2,
  Briefcase,
  ClipboardList,
  Files,
  Sparkles,
  Plus,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import { dashboardAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const PIE_COLORS = ['#f59e0b', '#3b82f6', '#10b981'];

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await dashboardAPI.getOverview();
        setData(res.data);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-white rounded-2xl border border-slate-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const monthlyStats = data?.monthlyStats || [];
  const statusBreakdown = data?.statusBreakdown || [];
  const recentActivities = data?.recentActivities || [];
  const recentProjects = data?.recentProjects || [];

  const kpiCards = [
    {
      label: 'Total Projects',
      value: stats.totalProjects ?? 0,
      icon: FolderKanban,
      color: 'from-blue-500 to-indigo-600',
      bg: 'bg-blue-50 text-blue-600',
      path: isAdmin ? '/all-projects' : '/my-projects',
    },
    {
      label: 'Active Projects',
      value: stats.activeProjects ?? 0,
      icon: Activity,
      color: 'from-indigo-500 to-purple-600',
      bg: 'bg-indigo-50 text-indigo-600',
      path: isAdmin ? '/all-projects' : '/my-projects',
    },
    {
      label: 'Completed Projects',
      value: stats.completedProjects ?? 0,
      icon: CheckCircle2,
      color: 'from-emerald-500 to-teal-600',
      bg: 'bg-emerald-50 text-emerald-600',
      path: isAdmin ? '/all-projects' : '/my-projects',
    },
    {
      label: 'Total Clients',
      value: stats.totalClients ?? 0,
      icon: Briefcase,
      color: 'from-purple-500 to-pink-600',
      bg: 'bg-purple-50 text-purple-600',
      path: '/clients',
    },
    {
      label: 'Pending Client Requirements',
      value: stats.pendingRequirements ?? 0,
      icon: ClipboardList,
      color: 'from-amber-500 to-orange-600',
      bg: 'bg-amber-50 text-amber-600',
      path: '/clients',
    },
    {
      label: 'Total Uploaded Files',
      value: stats.totalFiles ?? 0,
      icon: Files,
      color: 'from-sky-500 to-blue-600',
      bg: 'bg-sky-50 text-sky-600',
      path: '/admin-uploads',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isAdmin
              ? 'Full platform overview across projects, clients, files, and team productivity.'
              : 'Your assigned projects, client requirements, shared files, and creative workspace.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate('/ai-assistant')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition"
          >
            <Sparkles className="w-4 h-4" />
            Creative AI Assistant
          </button>
          <button
            onClick={() => navigate('/my-projects')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              onClick={() => navigate(card.path)}
              className="group text-left bg-white rounded-2xl border border-slate-200/80 p-5 hover:border-indigo-200 hover:shadow-soft transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">{card.label}</p>
                  <p className="text-3xl font-bold text-slate-900 mt-2">{card.value}</p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.bg}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-xs font-medium text-indigo-600 opacity-80 group-hover:opacity-100">
                <span>View details</span>
                <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Project Statistics */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Monthly Project Statistics
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Created vs completed projects across months ({new Date().getFullYear()})
              </p>
            </div>
            <button
              onClick={() => navigate('/reports')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Full Reports
            </button>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                  }}
                />
                <Legend />
                <Bar dataKey="created" name="Created" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <h2 className="text-base font-semibold text-slate-900">Project Status Breakdown</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Distribution of current project states
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {statusBreakdown.map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Projects & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Projects</h2>
            <button
              onClick={() => navigate(isAdmin ? '/all-projects' : '/my-projects')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </button>
          </div>
          {recentProjects.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No projects found.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentProjects.map((project) => (
                <div
                  key={project._id}
                  onClick={() =>
                    navigate(`${isAdmin ? '/all-projects' : '/my-projects'}?project=${project._id}`)
                  }
                  className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 px-2 rounded-xl transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {project.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {project.category} • {project.month} {project.year}
                    </p>
                  </div>
                  <StatusBadge value={project.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Activities</h2>
            <span className="text-xs text-slate-400">Live log</span>
          </div>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No recent activities yet.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {recentActivities.map((act) => (
                <div
                  key={act._id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-100"
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-800">
                      <span className="font-semibold">{act.user?.name || 'System'}</span>{' '}
                      {act.action}
                    </p>
                    {act.details && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{act.details}</p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(act.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
