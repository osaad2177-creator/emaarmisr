import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { notificationsApi } from '../../services/api';
import {
  HiOutlineHome, HiOutlineTicket, HiOutlineOfficeBuilding,
  HiOutlineUsers, HiOutlineDocumentReport, HiOutlineBell,
  HiOutlineCog, HiOutlineLogout, HiOutlineMenu, HiOutlineX,
  HiOutlinePhone
} from 'react-icons/hi';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/', label: 'Dashboard', icon: HiOutlineHome, exact: true },
  { to: '/tickets', label: 'Tickets', icon: HiOutlineTicket },
  { to: '/stores', label: 'Stores', icon: HiOutlineOfficeBuilding },
  { to: '/contacts', label: 'Contacts', icon: HiOutlinePhone },
  { to: '/reports', label: 'Reports', icon: HiOutlineDocumentReport },
  { to: '/notifications', label: 'Notifications', icon: HiOutlineBell },
];

const adminItems = [
  { to: '/admin', label: 'Admin Panel', icon: HiOutlineCog },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await notificationsApi.getAll();
        setUnreadCount(res.notifications?.filter(n => !n.read).length || 0);
      } catch {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  const NavItem = ({ to, label, icon: Icon, exact }) => (
    <NavLink
      to={to}
      end={exact}
      onClick={() => setSidebarOpen(false)}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group
        ${isActive
          ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
        }`
      }
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      <span>{label}</span>
      {label === 'Notifications' && unreadCount > 0 && (
        <span className="ml-auto bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </NavLink>
  );

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <HiOutlineOfficeBuilding className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <p className="text-slate-100 font-bold text-sm leading-none">RetailOps</p>
            <p className="text-slate-500 text-xs mt-0.5">Management System</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(item => <NavItem key={item.to} {...item} />)}

        {user?.role === 'admin' && (
          <>
            <div className="pt-4 pb-2 px-3">
              <p className="text-xs text-slate-600 font-semibold uppercase tracking-wider">Admin</p>
            </div>
            {adminItems.map(item => <NavItem key={item.to} {...item} />)}
          </>
        )}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-slate-800/50">
          <div className="w-8 h-8 bg-amber-500/20 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-amber-500 text-xs font-bold">
              {(user?.displayName || user?.email || 'U')[0].toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-200 text-xs font-medium truncate">
              {user?.displayName || user?.email}
            </p>
            <p className="text-slate-500 text-xs capitalize">{user?.role || 'staff'}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-slate-500 hover:text-red-400 transition-colors p-1"
            title="Logout"
          >
            <HiOutlineLogout className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900 border-r border-slate-800 flex-shrink-0">
        <Sidebar />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative flex flex-col w-72 bg-slate-900 border-r border-slate-800 z-10">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-200"
            >
              <HiOutlineX className="w-6 h-6" />
            </button>
            <Sidebar />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-slate-200">
            <HiOutlineMenu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-amber-500 rounded-md flex items-center justify-center">
              <HiOutlineOfficeBuilding className="w-4 h-4 text-slate-950" />
            </div>
            <span className="text-slate-100 font-bold text-sm">RetailOps</span>
          </div>
          <NavLink to="/notifications" className="relative text-slate-400 hover:text-slate-200">
            <HiOutlineBell className="w-6 h-6" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </NavLink>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 lg:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
