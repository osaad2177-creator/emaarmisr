import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { storesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  HiOutlinePlus, HiOutlineSearch, HiOutlineOfficeBuilding,
  HiOutlinePhone, HiOutlineLocationMarker, HiOutlineQrcode, HiOutlineX
} from 'react-icons/hi';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';

const CATEGORIES = ['food & beverage', 'fashion', 'electronics', 'services', 'entertainment', 'health & beauty', 'other'];

function StoreModal({ store, onClose, onSaved }) {
  const [form, setForm] = useState(store || { name: '', phone: '', location: '', category: 'other', floor: '', unit: '' });
  const [saving, setSaving] = useState(false);
  const inp = "w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-amber-500 transition-colors";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (store?.id) {
        await storesApi.update(store.id, form);
        toast.success('Store updated');
      } else {
        const res = await storesApi.create(form);
        toast.success('Store created');
        onSaved(res.store);
        onClose();
        setSaving(false);
        return;
      }
      onSaved({ ...store, ...form });
      onClose();
    } catch (err) { toast.error(err.message || 'Failed to save'); }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 w-full sm:max-w-lg sm:rounded-2xl border border-slate-800 max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 sticky top-0 bg-slate-900">
          <h2 className="text-slate-100 font-semibold">{store?.id ? 'Edit Store' : 'Add Store'}</h2>
          <button onClick={onClose}><HiOutlineX className="w-5 h-5 text-slate-500" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-slate-400 text-xs mb-1.5">Store Name *</label>
            <input className={inp} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Zara" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Phone</label>
              <input className={inp} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+20..." />
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Category *</label>
              <select className={inp} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-slate-400 text-xs mb-1.5">Location / Area</label>
            <input className={inp} value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="East Wing" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Floor</label>
              <input className={inp} value={form.floor} onChange={e => setForm(f => ({ ...f, floor: e.target.value }))} placeholder="G, 1, 2..." />
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Unit No.</label>
              <input className={inp} value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="A-101" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium py-2.5 rounded-lg transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-sm font-semibold py-2.5 rounded-lg transition-colors">
              {saving ? 'Saving...' : 'Save Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function QRModal({ store, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 max-w-xs w-full text-center">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-200 font-semibold">{store.name} QR</h3>
          <button onClick={onClose}><HiOutlineX className="w-5 h-5 text-slate-500" /></button>
        </div>
        <div className="bg-white p-4 rounded-xl inline-block">
          <QRCodeSVG value={store.qrData || `store:${store.id}`} size={200} />
        </div>
        <p className="text-slate-500 text-xs mt-3">Scan to view store details and report issues</p>
        <button
          onClick={onClose}
          className="mt-4 w-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm py-2.5 rounded-lg transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}

export default function StoresPage() {
  const { user } = useAuth();
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editStore, setEditStore] = useState(null);
  const [qrStore, setQRStore] = useState(null);

  useEffect(() => {
    storesApi.getAll({ search }).then(r => setStores(r.stores || [])).catch(() => {}).finally(() => setLoading(false));
  }, [search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this store?')) return;
    try {
      await storesApi.delete(id);
      setStores(prev => prev.filter(s => s.id !== id));
      toast.success('Store deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const canEdit = user?.role === 'admin' || user?.role === 'manager';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Stores</h1>
          <p className="text-slate-500 text-sm">{stores.length} stores</p>
        </div>
        {canEdit && (
          <button onClick={() => { setEditStore(null); setShowModal(true); }}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
            <HiOutlinePlus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Store</span>
          </button>
        )}
      </div>

      <div className="relative">
        <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-4 py-2.5 text-slate-200 text-sm placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
          placeholder="Search stores..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : stores.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
          <HiOutlineOfficeBuilding className="w-12 h-12 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No stores found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {stores.map(store => (
            <div key={store.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-amber-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <HiOutlineOfficeBuilding className="w-5 h-5 text-amber-500" />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setQRStore(store)}
                    className="p-1.5 text-slate-500 hover:text-amber-400 transition-colors"
                    title="Show QR code"
                  >
                    <HiOutlineQrcode className="w-4 h-4" />
                  </button>
                  {canEdit && (
                    <>
                      <button
                        onClick={() => { setEditStore(store); setShowModal(true); }}
                        className="p-1.5 text-slate-500 hover:text-slate-300 transition-colors text-xs font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(store.id)}
                        className="p-1.5 text-slate-600 hover:text-red-400 transition-colors text-xs"
                      >
                        Del
                      </button>
                    </>
                  )}
                </div>
              </div>

              <Link to={`/stores/${store.id}`} className="block">
                <h3 className="text-slate-200 font-semibold hover:text-amber-400 transition-colors">{store.name}</h3>
                <span className="inline-block mt-1 text-xs px-2 py-0.5 bg-slate-800 text-slate-400 rounded-full capitalize">{store.category}</span>
              </Link>

              <div className="mt-3 space-y-1.5">
                {store.phone && (
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <HiOutlinePhone className="w-3.5 h-3.5" />
                    <span>{store.phone}</span>
                  </div>
                )}
                {(store.location || store.floor || store.unit) && (
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <HiOutlineLocationMarker className="w-3.5 h-3.5" />
                    <span>{[store.location, store.floor && `Floor ${store.floor}`, store.unit].filter(Boolean).join(' · ')}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <StoreModal
          store={editStore}
          onClose={() => setShowModal(false)}
          onSaved={(s) => {
            if (editStore?.id) setStores(prev => prev.map(st => st.id === s.id ? s : st));
            else setStores(prev => [s, ...prev]);
          }}
        />
      )}

      {qrStore && <QRModal store={qrStore} onClose={() => setQRStore(null)} />}
    </div>
  );
}
