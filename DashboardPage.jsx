import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  HiOutlineTicket, HiOutlineCheckCircle, HiOutlineClock,
  HiOutlineExclamation, HiOutlineOfficeBuilding, HiOutlineTrendingUp,
  HiOutlinePlus, HiArrowRight
} from 'react-icons/hi';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts';

const StatCard = ({ title, value, icon: Icon, color, sub, trend }) => (
  <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 hover:border-slate-700 transition-colors">
    <div className="flex items-start justify-between mb-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      {trend !== undefined && (
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${trend >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
          {trend >= 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
    <p className="text-3xl font-bold text-slate-100">{value ?? '—'}</p>
    <p className="text-slate-400 text-sm mt-1">{title}</p>
    {sub && <p className="text-slate-600 text-xs mt-1">{sub}</p>}
  </div>
);

const statusColor = {
  open: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  in_progress: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  done: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  not_done: 'bg-red-500/10 text-red-400 border-red-500/20',
};

const priorityDot = { high: 'bg-red-500', medium: 'bg-amber-500', low: 'bg-slate-500' };

const PIE_COLORS = ['#f59e0b', '#3b82f6', '#10b981'];

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentTickets, setRecentTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await dashboardApi.getStats();
        setStats(res.stats);
        setRecentTickets(res.recentTickets || []);
      } catch {}
      setLoading(false);
    };
    fetch();
  }, []);

  const barData = stats ? [
    { name: 'Open', value: stats.tickets.open, fill: '#3b82f6' },
    { name: 'In Progress', value: stats.tickets.in_progress, fill: '#f59e0b' },
    { name: 'Done', value: stats.tickets.done, fill: '#10b981' },
    { name: 'Not Done', value: stats.tickets.not_done, fill: '#ef4444' },
  ] : [];

  const pieData = stats ? [
    { name: 'Maintenance', value: stats.byCategory.maintenance },
    { name: 'Cleaning', value: stats.byCategory.cleaning },
    { name: 'Retail', value: stats.byCategory.retail },
  ] : [];

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            Good {new Date().getHours() < 12 ? 'morning' : 'afternoon'}, {user?.displayName?.split(' ')[0] || 'there'} 👋
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Here's what's happening today</p>
        </div>
        <Link
          to="/tickets"
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          <HiOutlinePlus className="w-4 h-4" />
          <span className="hidden sm:inline">New Ticket</span>
        </Link>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Open Tickets" value={stats?.tickets.open} icon={HiOutlineTicket} color="bg-blue-500/10 text-blue-400" />
        <StatCard title="In Progress" value={stats?.tickets.in_progress} icon={HiOutlineClock} color="bg-amber-500/10 text-amber-400" />
        <StatCard title="Completed" value={stats?.tickets.done} icon={HiOutlineCheckCircle} color="bg-emerald-500/10 text-emerald-400" />
        <StatCard title="Delayed" value={stats?.tickets.delayed} icon={HiOutlineExclamation} color="bg-red-500/10 text-red-400" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Tickets" value={stats?.tickets.total} icon={HiOutlineTrendingUp} color="bg-purple-500/10 text-purple-400" />
        <StatCard title="High Priority" value={stats?.tickets.highPriority} icon={HiOutlineExclamation} color="bg-orange-500/10 text-orange-400" />
        <StatCard title="Total Stores" value={stats?.stores.total} icon={HiOutlineOfficeBuilding} color="bg-cyan-500/10 text-cyan-400" />
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <p className="text-slate-400 text-sm mb-2">Completion Rate</p>
          <p className="text-3xl font-bold text-slate-100">{stats?.completionRate ?? 0}%</p>
          <div className="mt-3 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${stats?.completionRate || 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 p-5">
          <h3 className="text-slate-200 font-semibold mb-4">Ticket Status Overview</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barData} barSize={32}>
              <XAxis dataKey="name" stroke="#475569" tick={{ fontSize: 12 }} />
              <YAxis stroke="#475569" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {barData.map((entry, index) => (
                  <Cell key={index} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <h3 className="text-slate-200 font-semibold mb-4">By Category</h3>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {pieData.map((d, i) => (
              <div key={d.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i] }} />
                  <span className="text-slate-400 text-xs">{d.name}</span>
                </div>
                <span className="text-slate-300 text-xs font-semibold">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Tickets */}
      <div className="bg-slate-900 rounded-xl border border-slate-800">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <h3 className="text-slate-200 font-semibold">Recent Tickets</h3>
          <Link to="/tickets" className="text-amber-500 hover:text-amber-400 text-sm font-medium flex items-center gap-1">
            View all <HiArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="divide-y divide-slate-800">
          {recentTickets.length === 0 ? (
            <p className="px-5 py-8 text-slate-500 text-sm text-center">No tickets yet</p>
          ) : recentTickets.map((ticket, i) => (
            <div key={i} className="px-5 py-3.5 flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${priorityDot[ticket.priority] || 'bg-slate-500'}`} />
              <div className="flex-1 min-w-0">
                <p className="text-slate-200 text-sm font-medium truncate">{ticket.title}</p>
                <p className="text-slate-500 text-xs mt-0.5">{ticket.storeName || 'General'} · {ticket.category}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full border flex-shrink-0 ${statusColor[ticket.status] || ''}`}>
                {ticket.status?.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
