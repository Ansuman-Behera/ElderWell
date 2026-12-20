export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const parts = String(dateStr).slice(0, 10).split('-');
  if (parts.length !== 3) return dateStr;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return dateObj.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatTime = (timeStr) => {
  if (!timeStr) return '';
  const [hourStr, minStr] = timeStr.split(':');
  const hour = Number(hourStr);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const formattedHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${formattedHour}:${minStr} ${ampm}`;
};

export const formatSessionMode = (mode) => {
  const map = {
    HOME: 'Home Visit',
    CENTER: 'Center Visit',
    ONLINE: 'Online Session',
  };
  return map[mode] || 'Online Session';
};

export const getModeBadgeClass = (mode) => {
  const map = {
    HOME: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CENTER: 'bg-teal-50 text-teal-700 border-teal-200',
    ONLINE: 'bg-sky-50 text-sky-700 border-sky-200',
  };
  return map[mode] || 'bg-slate-50 text-slate-700 border-slate-200';
};

export const getStatusBadgeClass = (status) => {
  const map = {
    CONFIRMED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    COMPLETED: 'bg-teal-50 text-teal-700 border-teal-200',
    CANCELLED: 'bg-red-50 text-red-700 border-red-200',
    PENDING_PAYMENT: 'bg-amber-50 text-amber-700 border-amber-200',
    PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    FAILED: 'bg-red-50 text-red-700 border-red-200',
    REFUNDED: 'bg-slate-100 text-slate-700 border-slate-300',
    PROCESSED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    NONE: 'bg-slate-50 text-slate-600 border-slate-200',
  };
  return map[status] || 'bg-slate-50 text-slate-700 border-slate-200';
};