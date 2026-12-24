import { lazy, Suspense } from 'react';
import { Route, Routes, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  HeartPulse,
  CalendarPlus,
  CalendarCheck,
  History,
  UserCircle,
  Users,
  Clock,
  CreditCard,
  ClipboardList,
  MapPin,
  Mail,
} from 'lucide-react';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import ChatAssistant from './components/common/ChatAssistant';
import LoadingSpinner from './components/common/LoadingSpinner';

import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import ServicesPage from './pages/public/ServicesPage';
import ServiceDetailsPage from './pages/public/ServiceDetailsPage';
import ContactPage from './pages/public/ContactPage';
import FaqPage from './pages/public/FaqPage';
import PrivacyPolicyPage from './pages/public/PrivacyPolicyPage';
import TermsPage from './pages/public/TermsPage';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyRegistrationOTP from './pages/auth/VerifyRegistrationOTP';
import ForgotPassword from './pages/auth/ForgotPassword';
import VerifyResetOTP from './pages/auth/VerifyResetOTP';
import ResetPassword from './pages/auth/ResetPassword';
import MagicLoginVerify from './pages/auth/MagicLoginVerify';

import UserDashboard from './pages/user/UserDashboard';
import BrowseServicesPage from './pages/user/BrowseServicesPage';
import BookAppointmentPage from './pages/user/BookAppointmentPage';
import MyBookingsPage from './pages/user/MyBookingsPage';
import BookingHistoryPage from './pages/user/BookingHistoryPage';
import ProfilePage from './pages/user/ProfilePage';

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageServicesPage = lazy(() => import('./pages/admin/ManageServicesPage'));
const ManageSlotsPage = lazy(() => import('./pages/admin/ManageSlotsPage'));
const ManageBookingsPage = lazy(() => import('./pages/admin/ManageBookingsPage'));
const ManageUsersPage = lazy(() => import('./pages/admin/ManageUsersPage'));
const ManagePaymentsPage = lazy(() => import('./pages/admin/ManagePaymentsPage'));
const ManageLocationsPage = lazy(() => import('./pages/admin/ManageLocationsPage'));
const ManageMessagesPage = lazy(() => import('./pages/admin/ManageMessagesPage'));

const USER_LINKS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/services', label: 'Browse Services', icon: HeartPulse },
  { to: '/dashboard/book', label: 'Book Appointment', icon: CalendarPlus },
  { to: '/dashboard/bookings', label: 'Upcoming Bookings', icon: CalendarCheck },
  { to: '/dashboard/history', label: 'History & Payments', icon: History },
  { to: '/dashboard/profile', label: 'Profile Settings', icon: UserCircle },
];

const ADMIN_LINKS = [
  { to: '/admin', label: 'Analytics Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/services', label: 'Services', icon: HeartPulse },
  { to: '/admin/slots', label: 'Appointment Slots', icon: Clock },
  { to: '/admin/bookings', label: 'Bookings', icon: ClipboardList },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/locations', label: 'PIN Codes & Centers', icon: MapPin },
  { to: '/admin/messages', label: 'Contact Inbox', icon: Mail },
];

function App() {
  return (
    <>
      <Suspense fallback={<LoadingSpinner fullScreen message="Loading ElderWell..." />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:id" element={<ServiceDetailsPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-registration-otp" element={<VerifyRegistrationOTP />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-reset-otp" element={<VerifyResetOTP />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/magic-login" element={<MagicLoginVerify />} />
          </Route>

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['USER']}>
                <DashboardLayout portalTitle="Member Care Portal" links={USER_LINKS} />
              </ProtectedRoute>
            }
          >
            <Route index element={<UserDashboard />} />
            <Route path="services" element={<BrowseServicesPage />} />
            <Route path="book" element={<BookAppointmentPage />} />
            <Route path="book/:serviceId" element={<BookAppointmentPage />} />
            <Route path="bookings" element={<MyBookingsPage />} />
            <Route path="history" element={<BookingHistoryPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <DashboardLayout portalTitle="Administrator Portal" links={ADMIN_LINKS} />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="services" element={<ManageServicesPage />} />
            <Route path="slots" element={<ManageSlotsPage />} />
            <Route path="bookings" element={<ManageBookingsPage />} />
            <Route path="users" element={<ManageUsersPage />} />
            <Route path="payments" element={<ManagePaymentsPage />} />
            <Route path="locations" element={<ManageLocationsPage />} />
            <Route path="messages" element={<ManageMessagesPage />} />
          </Route>

          <Route
            path="*"
            element={
              <div className="min-h-screen flex flex-col items-center justify-center bg-surface p-6 text-center">
                <h1 className="text-4xl font-bold text-ink">404 — Page Not Found</h1>
                <p className="mt-2 text-lg text-ink-muted">
                  The page you are looking for does not exist.
                </p>
                <Link
                  to="/"
                  className="mt-6 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-white"
                >
                  Return Home
                </Link>
              </div>
            }
          />
        </Routes>
      </Suspense>
      <ChatAssistant />
    </>
  );
}

export default App;