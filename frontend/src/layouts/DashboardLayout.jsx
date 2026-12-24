import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { HeartHandshake, Menu, X, LogOut, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AccessibilityMenu from '../components/common/AccessibilityMenu';
import NotificationBell from '../components/common/NotificationBell';
import ConfirmLogoutModal from '../components/common/ConfirmLogoutModal';

const DashboardLayout = ({ portalTitle, links }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleConfirmLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      setLogoutModalOpen(false);
      navigate('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-surface flex">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-20 items-center justify-between px-6 border-b border-slate-200">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-bold text-ink leading-tight">ElderWell</p>
                <p className="text-xs font-medium text-secondary">{portalTitle}</p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-3.5 text-base font-medium transition ${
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

          <div className="border-t border-slate-200 p-4 space-y-2">
            <Link
              to="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium text-ink-muted hover:bg-slate-100 hover:text-ink transition"
            >
              <Home className="w-5 h-5" />
              <span>Back to Home</span>
            </Link>
            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium text-red-600 hover:bg-red-50 transition"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-20 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden rounded-xl p-2.5 text-ink hover:bg-slate-100"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="hidden lg:block">
              <p className="text-sm font-medium text-ink-muted">{portalTitle}</p>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
              <NotificationBell />
              <AccessibilityMenu />

              <div className="text-right">
                <p className="text-sm sm:text-base font-semibold text-ink">{user?.name}</p>
                {user?.role === 'ADMIN' && (
                  <p className="text-xs font-medium text-primary">Administrator</p>
                )}
              </div>
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-lg">
                {user?.name?.charAt(0)?.toUpperCase() || 'E'}
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>

      <ConfirmLogoutModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        loading={loggingOut}
      />
    </>
  );
};

export default DashboardLayout;