import React, { useState, useEffect } from 'react';
import { contactsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { HiOutlinePlus, HiOutlineSearch, HiOutlinePhone, HiOutlineMail, HiOutlineX, HiOutlineUser } from 'react-icons/hi';
import toast from 'react-hot-toast';

const TYPES = ['maintenance', 'cleaning', 'retail', 'management', 'emergency', 'other'];

function ContactModal({ contact, onClose, onSaved }) {
  const [form, setForm] = useState(contact || { name: '', phone: '', email: '', company: '', type: 'other', notes: '' });
  const [saving, setSaving] = useState(false);
  const inp = "w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-amber-500 transition-colors";

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (contact?.id) { await contactsApi.update(contact.id, form); toast.success('Contact updated'); }
      else { const r = await contactsApi.create(form); toast.success('Contact added'); onSaved({ id: r.id, ...form }); onClose(); setSaving(false); return; }
      onSaved({ ...contact, ...form }); onClose();
    } catch (err) { toast.error(err.message || 'Failed'); }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 w-full sm:max-w-lg sm:rounded-2xl border border-slate-800 max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 sticky top-0 bg-slate-900">
          <h2 className="text-slate-100 font-semibold">{contact?.id ? 'Edit Contact' : 'Add Contact'}</h2>
          <button onClick={onClose}><HiOutlineX className="w-5 h-5 text-slate-500" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-slate-400 text-xs mb-1.5">Full Name *</label>
              <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Phone</label>
              <input className={inp} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Type *</label>
              <select className={inp} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-slate-400 text-xs mb-1.5">Email</label>
              <input className={inp} type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <label className="block text-slate-400 text-xs mb-1.5">Company</label>
              <input className={inp} value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <label className="block text-slate-400 text-xs mb-1.5">Notes</label>
              <textarea className={inp} rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium py-2.5 rounded-lg transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-sm font-semibold py-2.5 rounded-lg transition-colors">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const TYPE_COLORS = {
  maintenance: 'bg-orange-500/10 text-orange-400',
  cleaning: 'bg-cyan-500/10 text-cyan-400',
  retail: 'bg-purple-500/10 text-purple-400',
  management: 'bg-blue-500/10 text-blue-400',
  emergency: 'bg-red-500/10 text-red-400',
  other: 'bg-slate-700/50 text-slate-400',
};

export default function ContactsPage() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editContact, setEditContact] = useState(null);
  const canEdit = user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    contactsApi.getAll({ search, type: filterType }).then(r => setContacts(r.contacts || [])).catch(() => {}).finally(() => setLoading(false));
  }, [search, filterType]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete contact?')) return;
    try { await contactsApi.delete(id); setContacts(prev => prev.filter(c => c.id !== id)); toast.success('Deleted'); }
    catch { toast.error('Failed'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Contacts</h1>
          <p className="text-slate-500 text-sm">{contacts.length} contacts</p>
        </div>
        {canEdit && (
          <button onClick={() => { setEditContact(null); setShowModal(true); }}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
            <HiOutlinePlus className="w-4 h-4" /><span className="hidden sm:inline">Add Contact</span>
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <div className="flex-1 relative">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2.5 text-slate-200 text-sm placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
            placeholder="Search contacts..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5 text-slate-400 text-sm focus:outline-none focus:border-amber-500"
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
        >
          <option value="">All Types</option>
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48"><div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {contacts.map(contact => (
            <div key={contact.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center">
                  <span className="text-slate-300 text-sm font-bold">{contact.name[0].toUpperCase()}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${TYPE_COLORS[contact.type] || TYPE_COLORS.other}`}>{contact.type}</span>
              </div>
              <h3 className="text-slate-200 font-semibold text-sm">{contact.name}</h3>
              {contact.company && <p className="text-slate-500 text-xs mt-0.5">{contact.company}</p>}
              <div className="mt-3 space-y-1.5">
                {contact.phone && (
                  <a href={`tel:${contact.phone}`} className="flex items-center gap-2 text-amber-500 hover:text-amber-400 text-xs transition-colors">
                    <HiOutlinePhone className="w-3.5 h-3.5" />{contact.phone}
                  </a>
                )}
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-slate-500 hover:text-slate-300 text-xs transition-colors">
                    <HiOutlineMail className="w-3.5 h-3.5" />{contact.email}
                  </a>
                )}
              </div>
              {canEdit && (
                <div className="flex gap-2 mt-3 pt-3 border-t border-slate-800">
                  <button onClick={() => { setEditContact(contact); setShowModal(true); }} className="flex-1 text-slate-400 hover:text-slate-200 text-xs py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors">Edit</button>
                  <button onClick={() => handleDelete(contact.id)} className="flex-1 text-red-500 hover:text-red-400 text-xs py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors">Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {showModal && <ContactModal contact={editContact} onClose={() => setShowModal(false)} onSaved={(c) => {
        if (editContact?.id) setContacts(prev => prev.map(x => x.id === c.id ? c : x));
        else setContacts(prev => [c, ...prev]);
      }} />}
    </div>
  );
}
