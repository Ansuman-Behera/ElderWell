import { LogOut } from 'lucide-react';
import Modal from './Modal';

const ConfirmLogoutModal = ({ isOpen, onClose, onConfirm, loading = false }) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Confirm Logout" maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <LogOut className="w-5 h-5" />
          </div>
          <div>
            <p className="text-base font-semibold text-ink">
              Are you sure you want to logout?
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              You will need to login again to book or manage your wellness appointments.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50 transition"
          >
            Stay Logged In
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-60"
          >
            {loading ? 'Logging out...' : 'Yes, Logout'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmLogoutModal;