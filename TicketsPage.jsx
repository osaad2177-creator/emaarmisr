import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ticketsApi, storesApi, uploadApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  HiOutlinePlus, HiOutlineSearch, HiOutlineFilter,
  HiOutlineTicket, HiOutlineX, HiOutlinePhotograph
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useDropzone } from 'react-dropzone';

const STATUS_COLORS = {
  open: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  in_progress: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  done: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  not_done: 'bg-red-500/10 text-red-400 border-red-500/20',
};

const PRIORITY_COLORS = {
  high: 'text-red-400 bg-red-500/10',
  medium: 'text-amber-400 bg-amber-500/10',
  low: 'text-slate-400 bg-slate-700/50',
};

const CATEGORIES = ['maintenance', 'cleaning', 'retail'];
const PRIORITIES = ['high', 'medium', 'low'];
const TEAMS = ['Maintenance Team', 'Cleaning Team', 'Security', 'Management', 'IT Support'];
const STATUSES = ['open', 'in_progress', 'done', 'not_done'];

function CreateTicketModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', category: 'maintenance',
    priority: 'medium', storeId: '', storeName: '', assignedTeam: '',
  });
  const [stores, setStores] = useState([]);
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    storesApi.getAll().then(r => setStores(r.stores || [])).catch(() => {});
  }, []);

  const onDrop = useCallback(async (acceptedFiles) => {
    setUploading(true);
    try {
      const fd = new FormData();
      acceptedFiles.forEach(f => fd.append('images', f));
      const res = await uploadApi.uploadImages(fd);
      setImages(prev => [...prev, ...(res.images || [])]);
      toast.success(`${acceptedFiles.length} image(s) uploaded`);
    } catch {
      toast.error('Image upload failed');
    }
    setUploading(false);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [] }, maxFiles: 5
  });

  const handleStoreChange = (e) => {
    const store = stores.find(s => s.id === e.target.value);
    setForm(f => ({ ...f, storeId: e.target.value, storeName: store?.name || '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await ticketsApi.create({ ...form, images: images.map(i => i.url) });
      toast.success('Ticket created!');
      onCreated(res.ticket);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to create ticket');
    }
    setSaving(false);
  };

  const inp = "w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-amber-500 transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 w-full sm:max-w-2xl sm:rounded-2xl border border-slate-800 max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 sticky top-0 bg-slate-900 z-10">
          <h2 className="text-slate-100 font-semibold">Create New Ticket</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300"><HiOutlineX className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-slate-400 text-xs mb-1.5">Title *</label>
            <input className={inp} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="Describe the issue briefly" />
          </div>

          <div>
            <label className="block text-slate-400 text-xs mb-1.5">Description</label>
            <textarea className={inp} rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Provide more details..." />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Category *</label>
              <select className={inp} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Priority *</label>
              <select className={inp} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Store</label>
              <select className={inp} value={form.storeId} onChange={handleStoreChange}>
                <option value="">Select store...</option>
                {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Assigned Team</label>
              <select className={inp} value={form.assignedTeam} onChange={e => setForm(f => ({ ...f, assignedTeam: e.target.value }))}>
                <option value="">Select team...</option>
                {TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-slate-400 text-xs mb-1.5">Images</label>
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors
                ${isDragActive ? 'border-amber-500 bg-amber-500/5' : 'border-slate-700 hover:border-slate-600'}`}
            >
              <input {...getInputProps()} />
              <HiOutlinePhotograph className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">
                {uploading ? 'Uploading...' : isDragActive ? 'Drop images here' : 'Drag & drop or tap to upload'}
              </p>
              <p className="text-slate-600 text-xs mt-1">Max 5 images, 10MB each</p>
            </div>
            {images.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {images.map((img, i) => (
                  <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-700">
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages(prev => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-0.5 right-0.5 bg-black/70 rounded-full p-0.5 text-white"
                    >
                      <HiOutlineX className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium py-2.5 rounded-lg transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-sm font-semibold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2">
              {saving ? <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" /> : 'Create Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: '', category: '', priority: '' });
  const [showFilters, setShowFilters] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.priority) params.priority = filters.priority;
      if (search) params.search = search;
      const res = await ticketsApi.getAll(params);
      setTickets(res.tickets || []);
    } catch { toast.error('Failed to load tickets'); }
    setLoading(false);
  };

  useEffect(() => { fetchTickets(); }, [filters, search]);

  const handleStatusChange = async (ticketId, status) => {
    try {
      await ticketsApi.updateStatus(ticketId, status);
      toast.success('Status updated');
      setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status } : t));
    } catch { toast.error('Failed to update status'); }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Tickets</h1>
          <p className="text-slate-500 text-sm">{tickets.length} ticket{tickets.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          <HiOutlinePlus className="w-4 h-4" />
          <span className="hidden sm:inline">New Ticket</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2.5 text-slate-200 text-sm placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
            placeholder="Search tickets..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors
            ${showFilters ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'}`}
        >
          <HiOutlineFilter className="w-4 h-4" />
          <span className="hidden sm:inline">Filter</span>
        </button>
      </div>

      {showFilters && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-3 gap-3">
          {[
            { key: 'status', label: 'Status', opts: STATUSES },
            { key: 'category', label: 'Category', opts: CATEGORIES },
            { key: 'priority', label: 'Priority', opts: PRIORITIES },
          ].map(({ key, label, opts }) => (
            <div key={key}>
              <label className="block text-slate-500 text-xs mb-1">{label}</label>
              <select
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-300 text-sm focus:outline-none focus:border-amber-500"
                value={filters[key]}
                onChange={e => setFilters(f => ({ ...f, [key]: e.target.value }))}
              >
                <option value="">All</option>
                {opts.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}

      {/* Ticket List */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
          <HiOutlineTicket className="w-12 h-12 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No tickets found</p>
          <p className="text-slate-600 text-sm mt-1">Create your first ticket to get started</p>
        </div>
      ) : (
        <div className="space-y-2">
          {tickets.map(ticket => (
            <div key={ticket.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-colors">
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                  ticket.priority === 'high' ? 'bg-red-500' :
                  ticket.priority === 'medium' ? 'bg-amber-500' : 'bg-slate-500'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/tickets/${ticket.id}`} className="text-slate-200 font-medium text-sm hover:text-amber-400 transition-colors truncate">
                      {ticket.title}
                    </Link>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${PRIORITY_COLORS[ticket.priority]}`}>
                        {ticket.priority}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                    {ticket.storeName && <span className="text-slate-500 text-xs">{ticket.storeName}</span>}
                    <span className="text-slate-600 text-xs capitalize">{ticket.category}</span>
                    {ticket.assignedTeam && <span className="text-slate-600 text-xs">{ticket.assignedTeam}</span>}
                    <span className="text-slate-700 text-xs">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <select
                  value={ticket.status}
                  onChange={e => handleStatusChange(ticket.id, e.target.value)}
                  onClick={e => e.stopPropagation()}
                  className={`text-xs px-2 py-1 rounded-lg border bg-transparent cursor-pointer focus:outline-none flex-shrink-0 ${STATUS_COLORS[ticket.status]}`}
                >
                  {STATUSES.map(s => <option key={s} value={s} className="bg-slate-800 text-slate-200">{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              {ticket.images?.length > 0 && (
                <div className="mt-2 ml-5 flex gap-1.5">
                  {ticket.images.slice(0, 3).map((img, i) => (
                    <img key={i} src={img} alt="" className="w-10 h-10 rounded-md object-cover border border-slate-700" />
                  ))}
                  {ticket.images.length > 3 && (
                    <div className="w-10 h-10 rounded-md bg-slate-800 flex items-center justify-center text-slate-500 text-xs">
                      +{ticket.images.length - 3}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateTicketModal
          onClose={() => setShowCreate(false)}
          onCreated={(ticket) => setTickets(prev => [ticket, ...prev])}
        />
      )}
    </div>
  );
}
