import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { storesApi, ticketsApi } from '../services/api';
import { HiOutlineArrowLeft, HiOutlineTicket, HiOutlinePhone, HiOutlineLocationMarker } from 'react-icons/hi';
import { QRCodeSVG } from 'qrcode.react';

const STATUS_COLORS = {
  open: 'bg-blue-500/10 text-blue-400',
  in_progress: 'bg-amber-500/10 text-amber-400',
  done: 'bg-emerald-500/10 text-emerald-400',
  not_done: 'bg-red-500/10 text-red-400',
};

export default function StoreDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [store, setStore] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    storesApi.getById(id).then(r => {
      setStore(r.store);
      setTickets(r.tickets || []);
    }).catch(() => navigate('/stores')).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" /></div>;
  if (!store) return null;

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/stores')} className="text-slate-400 hover:text-slate-200">
          <HiOutlineArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-slate-100">{store.name}</h1>
        <span className="text-xs px-2 py-0.5 bg-slate-800 text-slate-400 rounded-full capitalize">{store.category}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-slate-300 font-semibold">Store Details</h3>
          {store.phone && <div className="flex items-center gap-2 text-slate-400 text-sm"><HiOutlinePhone className="w-4 h-4" />{store.phone}</div>}
          {store.location && <div className="flex items-center gap-2 text-slate-400 text-sm"><HiOutlineLocationMarker className="w-4 h-4" />{store.location}</div>}
          {store.floor && <div className="text-slate-400 text-sm">Floor: {store.floor}</div>}
          {store.unit && <div className="text-slate-400 text-sm">Unit: {store.unit}</div>}
          <div className="pt-2">
            <Link
              to={`/tickets?storeId=${id}`}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
            >
              <HiOutlineTicket className="w-4 h-4" /> Create Ticket
            </Link>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col items-center gap-3">
          <p className="text-slate-400 text-xs">QR Code</p>
          <div className="bg-white p-3 rounded-xl">
            <QRCodeSVG value={store.qrData || `store:${id}`} size={120} />
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-slate-200 font-semibold">Issue History</h3>
          <span className="text-slate-500 text-sm">{tickets.length} tickets</span>
        </div>
        <div className="divide-y divide-slate-800">
          {tickets.length === 0 ? (
            <p className="px-5 py-8 text-slate-500 text-sm text-center">No tickets for this store</p>
          ) : tickets.map(ticket => (
            <Link key={ticket.id} to={`/tickets/${ticket.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-800/50 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-slate-200 text-sm font-medium truncate">{ticket.title}</p>
                <p className="text-slate-500 text-xs mt-0.5">{new Date(ticket.createdAt).toLocaleDateString()} · {ticket.category}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${STATUS_COLORS[ticket.status]}`}>
                {ticket.status?.replace('_', ' ')}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
