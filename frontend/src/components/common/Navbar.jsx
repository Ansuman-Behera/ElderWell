import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  HeartHandshake,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  Home,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUserSidebar } from '../../context/UserSidebarContext';
import AccessibilityMenu from './AccessibilityMenu';

const SERVICE_MENU = {
  individual: [
    { label: 'Physiotherapy', to: '/services?category=Physiotherapy' },
    { label: 'Yoga & Meditation', to: '/services?category=Yoga%20and%20Meditation' },
    { label: 'Nutrition Consultation', to: '/services?category=Nutrition%20Consultation' },
    { label: 'General Wellness', to: '/services?category=General%20Wellness' },
    { label: 'Mental Wellness Support', to: '/services?category=Mental%20Wellness%20Support' },
    { label: 'Senior Fitness', to: '/services?category=Senior%20Fitness' },
  ],
  focus: [
    { label: 'Joint Pain & Mobility', to: '/services?category=Physiotherapy' },
    { label: 'Diabetes & Heart Diet', to: '/services?category=Nutrition%20Consultation' },
    { label: 'Balance & Fall Prevention', to: '/services?category=Senior%20Fitness' },
    { label: 'Sleep & Breathing', to: '/services?category=Yoga%20and%20Meditation' },
    { label: 'Memory & Companionship', to: '/services?category=Mental%20Wellness%20Support' },
  ],
  audience: [
    { label: 'For Senior Citizens', to: '/services' },
    { label: 'For Your Parents', to: '/about' },
    { label: 'Preventive Check-Ins', to: '/services?category=General%20Wellness' },
    { label: 'Book a Session', to: '/dashboard/book' },
  ],
};

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const { user, logout } = useAuth();
  const sidebarCtx = useUserSidebar();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-3">
          <div className="flex items-center gap-3 shrink-0">
            {/* 3-Horizontal-Bar Toggle for Logged-In Member Vertical Menu */}
            {user?.role === 'USER' && sidebarCtx && (
              <button
                type="button"
                onClick={sidebarCtx.toggleSidebar}
                title="Toggle Member Menu"
                aria-label="Toggle member sidebar"
                className="rounded-xl border border-slate-200 p-2.5 text-ink hover:bg-slate-100 transition"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <Link to="/" className="group flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary group-hover:scale-105 transition-transform">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xl font-bold text-ink tracking-tight block leading-none">
                  ELDERWELL
                </span>
                <span className="text-[10px] font-semibold tracking-widest text-secondary uppercase">
                  Active Senior Care
                </span>
              </div>
            </Link>
          </div>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1.5">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-2 rounded-full px-4 py-2 text-base font-medium transition-all ${
                  isActive
                    ? 'bg-primary-light text-primary font-semibold'
                    : 'text-ink-muted hover:text-ink hover:bg-slate-100'
                }`
              }
            >
              <Home className="w-4 h-4" />
              Home
            </NavLink>

            <div
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMegaOpen((p) => !p)}
                aria-expanded={megaOpen}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-base font-medium text-ink-muted hover:text-ink hover:bg-slate-100 transition"
              >
                <span>Services</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    megaOpen ? 'rotate-180 text-primary' : ''
                  }`}
                />
              </button>

              {megaOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-[660px] animate-fade-in">
                  <div className="rounded-2xl bg-white border border-slate-200 shadow-xl p-7 grid grid-cols-3 gap-6">
                    <div>
                      <p className="text-sm font-bold text-ink pb-2.5 mb-3 border-b border-slate-100">
                        Individual Services
                      </p>
                      <ul className="space-y-2.5">
                        {SERVICE_MENU.individual.map((item) => (
                          <li key={item.label}>
                            <Link
                              to={item.to}
                              onClick={() => setMegaOpen(false)}
                              className="text-sm text-ink-muted hover:text-primary font-medium transition block"
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink pb-2.5 mb-3 border-b border-slate-100">
                        Wellness Focus
                      </p>
                      <ul className="space-y-2.5">
                        {SERVICE_MENU.focus.map((item) => (
                          <li key={item.label}>
                            <Link
                              to={item.to}
                              onClick={() => setMegaOpen(false)}
                              className="text-sm text-ink-muted hover:text-primary font-medium transition block"
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink pb-2.5 mb-3 border-b border-slate-100">
                        Care Programs
                      </p>
                      <ul className="space-y-2.5">
                        {SERVICE_MENU.audience.map((item) => (
                          <li key={item.label}>
                            <Link
                              to={item.to}
                              onClick={() => setMegaOpen(false)}
                              className="text-sm text-ink-muted hover:text-primary font-medium transition block"
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-base font-medium transition-all ${
                  isActive
                    ? 'bg-primary-light text-primary font-semibold'
                    : 'text-ink-muted hover:text-ink hover:bg-slate-100'
                }`
              }
            >
              About Us
            </NavLink>

            <NavLink
              to="/faq"
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-base font-medium transition-all ${
                  isActive
                    ? 'bg-primary-light text-primary font-semibold'
                    : 'text-ink-muted hover:text-ink hover:bg-slate-100'
                }`
              }
            >
              FAQ
            </NavLink>

            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-base font-medium transition-all ${
                  isActive
                    ? 'bg-primary-light text-primary font-semibold'
                    : 'text-ink-muted hover:text-ink hover:bg-slate-100'
                }`
              }
            >
              Contact
            </NavLink>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <AccessibilityMenu />

            {user ? (
              user.role === 'ADMIN' ? (
                <>
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover transition shadow-sm"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Admin Portal
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2.5 text-sm font-medium text-ink hover:bg-slate-50 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/dashboard/profile"
                    className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-surface pl-1.5 pr-3.5 py-1 hover:bg-slate-100 transition"
                  >
                    <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold">
                      {user.name?.charAt(0)?.toUpperCase() || 'E'}
                    </div>
                    <span className="text-sm font-semibold text-ink max-w-[130px] truncate">
                      {user.name}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-ink hover:bg-slate-50 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </>
              )
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-base font-semibold text-ink hover:bg-slate-100 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-primary px-5 py-2.5 text-base font-semibold text-white hover:bg-primary-hover transition shadow-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <div className="md:hidden">
              <AccessibilityMenu />
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="rounded-xl p-2.5 text-ink hover:bg-slate-100"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 py-4 space-y-2 animate-fade-in">
            {[
              { to: '/', label: 'Home' },
              { to: '/services', label: 'Services' },
              { to: '/about', label: 'About Us' },
              { to: '/faq', label: 'FAQ' },
              { to: '/contact', label: 'Contact' },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-3 text-base font-medium ${
                    isActive ? 'bg-primary-light text-primary font-semibold' : 'text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    to={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-primary px-4 py-3 text-center text-base font-semibold text-white"
                  >
                    {user.role === 'ADMIN' ? 'Admin Portal' : 'My Overview'}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-slate-300 px-4 py-3 text-base font-medium text-ink"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-slate-300 px-4 py-3 text-center text-base font-semibold text-ink"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-primary px-4 py-3 text-center text-base font-semibold text-white"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;