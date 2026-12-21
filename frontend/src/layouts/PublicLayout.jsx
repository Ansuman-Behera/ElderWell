import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  HeartPulse,
  CalendarPlus,
  CalendarCheck,
  History,
  UserCircle,
  X,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import { useAuth } from '../context/AuthContext';
import { useUserSidebar } from '../context/UserSidebarContext';

const USER_SIDEBAR_LINKS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/services', label: 'Browse Services', icon: HeartPulse },
  { to: '/dashboard/book', label: 'Book Appointment', icon: CalendarPlus },
  { to: '/dashboard/bookings', label: 'Upcoming Bookings', icon: CalendarCheck },
  { to: '/dashboard/history', label: 'History & Payments', icon: History },
  { to: '/dashboard/profile', label: 'Profile Settings', icon: UserCircle },
];

const PublicLayout = () => {
  const { user } = useAuth();
  const sidebarCtx = useUserSidebar();
  const location = useLocation();
  const isMember = user?.role === 'USER';
  const isDashboardSubRoute = location.pathname.startsWith('/dashboard');

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Navbar />

      <div className="flex-1 flex relative">
        {isMember && sidebarCtx?.sidebarOpen && (
          <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 px-4 py-6">
            <nav aria-label="Member navigation" className="space-y-1.5 sticky top-24">
              {USER_SIDEBAR_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium transition ${
                        isActive
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
                      }`
                    }
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        )}

        {isMember && sidebarCtx?.mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              onClick={() => sidebarCtx.setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/50"
            />
            <aside className="relative z-10 w-72 bg-white h-full border-r border-slate-200 p-5 flex flex-col">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <span className="text-base font-bold text-ink">Member Menu</span>
                <button
                  type="button"
                  onClick={() => sidebarCtx.setMobileSidebarOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1.5">
                {USER_SIDEBAR_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => sidebarCtx.setMobileSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium transition ${
                          isActive
                            ? 'bg-primary text-white shadow-sm'
                            : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
                        }`
                      }
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        <main className="flex-1 min-w-0">
          {isDashboardSubRoute ? (
            <div className="max-w-7xl mx-auto p-4 sm:p-8">
              <Outlet />
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default PublicLayout;