import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { DEMO_EMAIL } from '../services/demoAccess';
import { CONTACT_ADMIN } from '../services/demoApi';
import { api } from '../services/api';
import {
  LayoutDashboard,
  Users,
  GitPullRequest,
  CheckSquare,
  Calendar,
  BarChart3,
  LogOut,
  Bell,
  Sun,
  Moon,
  Search,
  Menu,
  X,
  Check,
} from 'lucide-react';

interface Notification {
  _id: string;
  type: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data.data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.trim().length > 1) {
        try {
          const response = await api.get(`/search?q=${searchQuery}`);
          setSearchResults(response.data.data);
          setSearchOpen(true);
        } catch (error) {
          console.error('Error searching:', error);
        }
      } else {
        setSearchResults(null);
        setSearchOpen(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark read:', error);
    }
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Leads', path: '/leads', icon: Users },
    { name: 'Pipeline', path: '/pipeline', icon: GitPullRequest },
    { name: 'Customers', path: '/customers', icon: Users },
    { name: 'Tasks', path: '/tasks', icon: CheckSquare },
    { name: 'Meetings', path: '/meetings', icon: Calendar },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
  ];

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--app-bg)] font-sans text-[var(--text-main)] transition-colors duration-200">
      
      {/* SIDEBAR FOR DESKTOP */}
      <aside className="hidden md:flex flex-col w-64 bg-[#0F172A] m-4 mr-0 rounded-[20px] p-4 transition-all duration-300 shadow-md border border-[#334155]">
        {/* LOGO */}
        <div className="flex items-center gap-3 px-2 py-4 border-b border-[#334155]">
          <div className="w-8 h-8 rounded-xl bg-[#2563EB] flex items-center justify-center text-white font-bold text-lg shadow-sm shadow-[#2563EB]/40">
            P
          </div>
          <span className="text-xl font-bold text-[#F8FAFC]">
            PipelineOS
          </span>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-1.5 mt-6">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-[#2563EB] text-[#F8FAFC] shadow-sm'
                    : 'text-[#CBD5E1] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                }`
              }
            >
              <item.icon className={`w-4 h-4 ${({ isActive }: any) => isActive ? 'text-[#F8FAFC]' : 'text-[#CBD5E1]'}`} />
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* USER PROFILE INFO */}
        <div className="border-t border-[#334155] pt-4 mt-auto">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-9 h-9 rounded-full bg-[#1E293B] border border-[#334155] flex items-center justify-center text-[#F8FAFC] font-semibold text-sm">
              {user?.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#F8FAFC] truncate">{user?.name}</p>
              <p className="text-xs text-[#94A3B8] truncate capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#EF4444]/10 rounded-xl transition duration-200 font-medium"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* MOBILE SIDEBAR MODAL */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex bg-[#020617]/60 backdrop-blur-sm transition-all duration-300">
          <div className="w-64 bg-[#0F172A] p-4 flex flex-col h-full animate-in slide-in-from-left duration-200 shadow-2xl border-r border-[#334155]">
            <div className="flex items-center justify-between pb-4 border-b border-[#334155]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#2563EB] flex items-center justify-center text-white font-bold text-lg">
                  P
                </div>
                <span className="text-xl font-bold text-[#F8FAFC]">
                  PipelineOS
                </span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="text-[#CBD5E1] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <nav className="flex-1 space-y-1.5 mt-6">
              {navItems.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${
                      isActive
                        ? 'bg-[#2563EB] text-[#F8FAFC] shadow-sm'
                        : 'text-[#CBD5E1] hover:bg-[#1E293B] hover:text-[#F8FAFC]'
                    }`
                  }
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </NavLink>
              ))}
            </nav>
            
            <div className="border-t border-[#334155] pt-4">
              <div className="flex items-center gap-3 px-2 mb-3">
                <div className="w-9 h-9 rounded-full bg-[#1E293B] border border-[#334155] flex items-center justify-center text-[#F8FAFC] font-semibold">
                  {user?.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#F8FAFC] truncate">{user?.name}</p>
                  <p className="text-xs text-[#94A3B8] truncate capitalize">{user?.role}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#EF4444]/10 rounded-xl transition duration-200 font-medium"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col h-full overflow-hidden p-4">
        
        {/* HEADER */}
        <header className="h-[70px] shrink-0 w-full bg-[var(--nav-bg)] rounded-[20px] px-6 flex items-center justify-between mb-6 shadow-sm border border-[var(--border-subtle)] transition-colors duration-200 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--border-subtle)]"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* BREADCRUMB */}
            <div className="hidden lg:block text-sm font-medium text-[var(--text-soft)] mr-4">
               Dashboard <span className="mx-1 text-[var(--text-disabled)]">/</span> Workspace
            </div>

            {/* GLOBAL SEARCH */}
            <div className="relative" ref={searchRef}>
              <div className="ent-input flex items-center px-3 py-2 w-64 lg:w-96">
                <Search className="w-4 h-4 text-[var(--text-disabled)] mr-2" />
                <input
                  type="text"
                  placeholder="Global search (press / to focus)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchOpen(true)}
                  className="bg-transparent border-none outline-none text-sm w-full focus:ring-0 text-[var(--text-main)] placeholder-[var(--text-disabled)]"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-xs text-[var(--text-disabled)] hover:text-[var(--text-main)]">
                    Clear
                  </button>
                )}
              </div>

              {/* SEARCH DROPDOWN */}
              {searchOpen && searchResults && (
                <div className="absolute top-12 left-0 w-full min-w-[300px] ent-glass-modal rounded-[20px] p-4 shadow-lg z-50 max-h-96 overflow-y-auto">
                  <h3 className="text-[10px] font-bold text-[var(--text-disabled)] tracking-wider uppercase mb-3">Search Results</h3>
                  
                  {searchResults.leads?.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-semibold text-[var(--color-primary-500)] mb-1">Leads</h4>
                      {searchResults.leads.map((l: any) => (
                        <Link key={l._id} to={`/leads`} onClick={() => setSearchOpen(false)} className="block text-sm p-1.5 rounded hover:bg-[var(--border-subtle)]">
                          {l.name} - <span className="text-xs text-[var(--text-soft)]">{l.company}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {searchResults.customers?.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-semibold text-[var(--color-primary-500)] mb-1">Customers</h4>
                      {searchResults.customers.map((c: any) => (
                        <Link key={c._id} to={`/customers`} onClick={() => setSearchOpen(false)} className="block text-sm p-1.5 rounded hover:bg-[var(--border-subtle)]">
                          {c.company}
                        </Link>
                      ))}
                    </div>
                  )}

                  {searchResults.deals?.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-xs font-semibold text-[var(--color-secondary-500)] mb-1">Deals</h4>
                      {searchResults.deals.map((d: any) => (
                        <Link key={d._id} to={`/pipeline`} onClick={() => setSearchOpen(false)} className="block text-sm p-1.5 rounded hover:bg-[var(--border-subtle)]">
                          {d.title} - <span className="text-xs text-[var(--color-status-warning)] font-medium">${d.value}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {searchResults.tasks?.length > 0 && (
                    <div className="mb-2">
                      <h4 className="text-xs font-semibold text-[var(--color-status-info)] mb-1">Tasks</h4>
                      {searchResults.tasks.map((t: any) => (
                        <Link key={t._id} to={`/tasks`} onClick={() => setSearchOpen(false)} className="block text-sm p-1.5 rounded hover:bg-[var(--border-subtle)]">
                          {t.title}
                        </Link>
                      ))}
                    </div>
                  )}

                  {Object.values(searchResults).every((arr: any) => arr?.length === 0) && (
                    <p className="text-sm text-[var(--text-soft)] py-4 text-center">No results match your query.</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* THEME TOGGLE */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-[var(--text-soft)] hover:bg-[var(--border-subtle)] hover:text-[var(--text-main)] transition duration-200"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* NOTIFICATIONS */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 rounded-xl text-[var(--text-soft)] hover:bg-[var(--border-subtle)] hover:text-[var(--text-main)] relative transition duration-200"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#EF4444] text-white rounded-full text-[10px] flex items-center justify-center font-bold shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute top-12 right-0 w-80 ent-glass-modal rounded-[20px] p-4 shadow-lg z-50 border border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)] mb-3">
                    <span className="text-sm font-bold text-[var(--text-main)]">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-xs bg-[#EF4444]/10 text-[#EF4444] px-2 py-0.5 rounded-full font-semibold">{unreadCount} unread</span>
                    )}
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--text-soft)] text-center py-4">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`p-3 rounded-[12px] text-xs flex justify-between gap-2 border transition duration-200 ${
                            n.read
                              ? 'bg-[var(--card-bg)] border-[var(--border-subtle)] text-[var(--text-soft)]'
                              : 'bg-[var(--color-primary-500)]/5 border-[var(--color-primary-500)]/20 font-medium text-[var(--color-primary-500)]'
                          }`}
                        >
                          <div className="flex-1">
                            <p>{n.message}</p>
                            <span className={`text-[10px] block mt-1.5 ${n.read ? 'text-[var(--text-disabled)]' : 'text-[var(--color-primary-500)]/70'}`}>
                              {new Date(n.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {!n.read && (
                            <button
                              onClick={() => handleMarkAsRead(n._id)}
                              className="text-[var(--color-primary-500)] self-center hover:bg-[var(--color-primary-500)]/10 p-1.5 rounded-lg"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            
            {/* AVATAR IN NAVBAR */}
            <div className="hidden md:flex ml-2 w-9 h-9 rounded-full bg-[var(--color-primary-500)] text-white flex-items-center justify-center font-bold text-sm shadow-sm cursor-pointer items-center">
              {user?.name.charAt(0)}
            </div>
          </div>
        </header>

        {/* CONTENT STAGE */}
        <main className="flex-1 overflow-y-auto pr-1">
          {user?.email === DEMO_EMAIL && <div className="mb-4 rounded-xl border border-blue-500/25 bg-blue-500/5 p-3 text-xs text-[var(--text-soft)]">Public demo account · Sample data only. Changes are temporary. <a href={CONTACT_ADMIN} target="_blank" rel="noreferrer" className="font-semibold text-emerald-600 underline">Contact the administrator on WhatsApp for real workspace access.</a></div>}
          <Outlet />
        </main>
      </div>
    </div>
  );
};
