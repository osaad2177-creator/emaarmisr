import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ticketsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { HiOutlineArrowLeft, HiOutlineClock, HiOutlineUser, HiOutlineOfficeBuilding } from 'react-icons/hi';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  open: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  in_progress: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  done: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  not_done: 'bg-red-500/10 text-red-400 border-red-500/20',
};

const STATUSES = ['open', 'in_progress', 'done', 'not_done'];

export default function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [addingComment, setAddingComment] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await ticketsApi.getById(id);
        setTicket(res.ticket);
        setHistory(res.history || []);
      } catch { toast.error('Failed to load ticket'); navigate('/tickets'); }
      setLoading(false);
    };
    fetch();
  }, [id]);

  const handleStatusChange = async (status) => {
    try {
      await ticketsApi.updateStatus(id, status);
      setTicket(t => ({ ...t, status }));
      toast.success('Status updated');
    } catch { toast.error('Failed to update'); }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setAddingComment(true);
    try {
      await ticketsApi.addComment(id, { text: comment });
      setHistory(prev => [...prev, {
        action: 'comment',
        by: user.displayName || user.email,
        timestamp: new Date().toISOString(),
        text: comment,
      }]);
      setComment('');
      toast.success('Comment added');
    } catch { toast.error('Failed to add comment'); }
    setAddingComment(false);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!ticket) return null;

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/tickets')} className="text-slate-400 hover:text-slate-200">
          <HiOutlineArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-100 truncate">{ticket.title}</h1>
      </div>

      {/* Main card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        {/* Status row */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-sm px-3 py-1 rounded-full border font-medium ${STATUS_COLORS[ticket.status]}`}>
              {ticket.status?.replace('_', ' ')}
            </span>
            <span className={`text-xs px-2 py-1 rounded-full ${
              ticket.priority === 'high' ? 'bg-red-500/10 text-red-400' :
              ticket.priority === 'medium' ? 'bg-amber-500/10 text-amber-400' :
              'bg-slate-700/50 text-slate-400'
            }`}>
              {ticket.priority} priority
            </span>
            <span className="text-xs px-2 py-1 bg-slate-800 text-slate-400 rounded-full capitalize">
              {ticket.category}
            </span>
          </div>
          <select
            value={ticket.status}
            onChange={e => handleStatusChange(e.target.value)}
            className="bg-amber-500 text-slate-950 text-xs font-semibold px-3 py-1.5 rounded-lg focus:outline-none cursor-pointer"
          >
            {STATUSES.map(s => <option key={s} value={s} className="bg-slate-800 text-slate-200">{s.replace('_', ' ')}</option>)}
          </select>
        </div>

        {/* Details */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          {ticket.storeName && (
            <div className="flex items-center gap-2 text-slate-400">
              <HiOutlineOfficeBuilding className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{ticket.storeName}</span>
            </div>
          )}
          {ticket.assignedTeam && (
            <div className="flex items-center gap-2 text-slate-400">
              <HiOutlineUser className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{ticket.assignedTeam}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-slate-400">
            <HiOutlineClock className="w-4 h-4 flex-shrink-0" />
            <span>{new Date(ticket.createdAt).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <HiOutlineUser className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">by {ticket.createdByName}</span>
          </div>
        </div>

        {ticket.description && (
          <div>
            <p className="text-slate-500 text-xs mb-1">Description</p>
            <p className="text-slate-300 text-sm whitespace-pre-wrap">{ticket.description}</p>
          </div>
        )}

        {/* Images */}
        {ticket.images?.length > 0 && (
          <div>
            <p className="text-slate-500 text-xs mb-2">Images</p>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {ticket.images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt=""
                  className="aspect-square w-full object-cover rounded-lg border border-slate-700 cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => setSelectedImage(img)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h3 className="text-slate-200 font-semibold mb-4">Activity</h3>
        <div className="space-y-3">
          {history.map((item, i) => (
            <div key={i} className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center flex-shrink-0 text-xs text-slate-400 font-bold">
                {(item.by || 'S')[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-slate-300 text-sm font-medium">{item.by}</span>
                  <span className="text-slate-600 text-xs">{new Date(item.timestamp).toLocaleString()}</span>
                </div>
                {item.action === 'comment' && (
                  <p className="text-slate-400 text-sm mt-0.5">{item.text}</p>
                )}
                {item.action === 'status_changed' && (
                  <p className="text-slate-500 text-sm mt-0.5">
                    Changed status to <span className="text-slate-300">{item.newStatus?.replace('_', ' ')}</span>
                    {item.note && ` — ${item.note}`}
                  </p>
                )}
                {item.action === 'created' && (
                  <p className="text-slate-500 text-sm mt-0.5">{item.note}</p>
                )}
                {item.action === 'updated' && (
                  <p className="text-slate-500 text-sm mt-0.5">Updated: {item.changes?.join(', ')}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add comment */}
        <form onSubmit={handleComment} className="mt-4 flex gap-2">
          <input
            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-sm placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
            placeholder="Add a comment..."
            value={comment}
            onChange={e => setComment(e.target.value)}
          />
          <button
            type="submit"
            disabled={!comment.trim() || addingComment}
            className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            Post
          </button>
        </form>
      </div>

      {/* Image Lightbox */}
      {selectedImage && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
          <img src={selectedImage} alt="" className="max-w-full max-h-full rounded-xl object-contain" />
        </div>
      )}
    </div>
  );
}
