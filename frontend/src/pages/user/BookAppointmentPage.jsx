import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  CreditCard,
  Banknote,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  Info,
  FileDown,
  Home,
  Building2,
  Video,
  MapPin,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import useAutoSync from '../../hooks/useAutoSync';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatSessionMode,
} from '../../utils/formatters';
import { loadRazorpayScript } from '../../utils/loadRazorpay';
import { downloadBookingReceipt } from '../../utils/downloadReceipt';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

const getIstCutoff = (offsetMinutes = 30) => {
  const target = new Date(Date.now() + offsetMinutes * 60 * 1000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(target);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour;
  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    timeStr: `${hour}:${map.minute}`,
  };
};

const formatDayTile = (dateStr) => {
  const todayStr = getIstCutoff(0).dateStr;
  const tomorrowStr = getIstCutoff(24 * 60).dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = dt.toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase();
  const month = dt.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase();

  let topLabel = weekday;
  if (dateStr === todayStr) topLabel = 'TODAY';
  else if (dateStr === tomorrowStr) topLabel = 'TOMORROW';

  return { topLabel, dayNum: String(d).padStart(2, '0'), month };
};

const MODE_META = {
  HOME: {
    label: 'Home Visit',
    desc: 'Specialist visits your home address',
    icon: Home,
  },
  CENTER: {
    label: 'Center Visit',
    desc: 'Visit an ElderWell care hub',
    icon: Building2,
  },
  ONLINE: {
    label: 'Online Session',
    desc: 'Join guided session from anywhere',
    icon: Video,
  },
};

const BookAppointmentPage = () => {
  const { serviceId: paramServiceId } = useParams();
  const [searchParams] = useSearchParams();
  const initialSlotId = searchParams.get('slotId') || '';
  const initialMode = searchParams.get('mode') || '';
  const initialCenterId = searchParams.get('centerId') || '';
  const { user } = useAuth();

  const [services, setServices] = useState([]);
  const [centers, setCenters] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(paramServiceId || '');
  const [sessionMode, setSessionMode] = useState(initialMode || '');
  const [selectedCenterId, setSelectedCenterId] = useState(initialCenterId || '');

  // Home Visit PIN & address state
  const [pinCode, setPinCode] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinStatus, setPinStatus] = useState({
    checked: false,
    serviceable: false,
    message: '',
    loading: false,
  });

  const [slots, setSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState(initialSlotId);
  const [paymentMethod, setPaymentMethod] = useState('PREPAID');
  const [notes, setNotes] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [paymentAlert, setPaymentAlert] = useState(null);
  const [confirmedResult, setConfirmedResult] = useState(null);

  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [svcRes, centerRes] = await Promise.all([
          api.get('/services'),
          api.get('/locations/centers'),
        ]);
        const list = svcRes.data.services || [];
        const centerList = centerRes.data.centers || [];
        setServices(list);
        setCenters(centerList);

        if (!paramServiceId && list.length > 0) {
          setSelectedServiceId(list[0]._id);
        }
        if (!initialCenterId && centerList.length > 0) {
          setSelectedCenterId(centerList[0]._id);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load services or centers');
      } finally {
        setLoadingServices(false);
      }
    };
    fetchInitialData();
  }, [paramServiceId, initialCenterId]);

  const selectedService = useMemo(
    () => services.find((s) => s._id === selectedServiceId),
    [services, selectedServiceId]
  );

  // Sync valid sessionMode whenever service changes
  useEffect(() => {
    if (!selectedService) return;
    const allowed = selectedService.availableModes?.length
      ? selectedService.availableModes
      : ['ONLINE'];
    if (initialMode && allowed.includes(initialMode) && sessionMode === '') {
      setSessionMode(initialMode);
    } else if (!allowed.includes(sessionMode)) {
      setSessionMode(allowed[0]);
    }
  }, [selectedService, initialMode, sessionMode]);

  // Enforce eligible payment method: ONLINE allows PREPAID only
  useEffect(() => {
    if (sessionMode === 'ONLINE' && paymentMethod === 'COD') {
      setPaymentMethod('PREPAID');
    }
  }, [sessionMode, paymentMethod]);

  const syncAvailableSlots = async ({ silent = false } = {}) => {
    if (!selectedServiceId || !sessionMode) return;
    if (sessionMode === 'CENTER' && !selectedCenterId) return;

    try {
      if (!silent) {
        setLoadingSlots(true);
        setError('');
      }
      const { data } = await api.get('/slots/available', {
        params: {
          serviceId: selectedServiceId,
          sessionMode,
          ...(sessionMode === 'CENTER' ? { centerId: selectedCenterId } : {}),
        },
      });
      const list = data.slots || [];
      setSlots(list);

      if (!silent) {
        if (initialSlotId) {
          const match = list.find((s) => s._id === initialSlotId);
          if (match) {
            setSelectedDate(match.date);
            if (match.isBookable) setSelectedSlotId(match._id);
            return;
          }
        }
        if (list.length > 0) {
          setSelectedDate(list[0].date);
          setSelectedSlotId('');
        } else {
          setSelectedDate('');
          setSelectedSlotId('');
        }
      }
    } catch (err) {
      if (!silent) setError(err.response?.data?.message || 'Unable to load appointment slots');
    } finally {
      if (!silent) setLoadingSlots(false);
    }
  };

  useEffect(() => {
    syncAvailableSlots({ silent: false });
  }, [selectedServiceId, sessionMode, selectedCenterId, initialSlotId]);

  useAutoSync(
    () => syncAvailableSlots({ silent: true }),
    15000,
    Boolean(selectedServiceId && sessionMode && !confirmedResult)
  );

  const handleCheckPin = async () => {
    const cleaned = pinCode.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setPinStatus({
        checked: true,
        serviceable: false,
        message: 'Please enter a valid 6-digit Indian PIN code.',
        loading: false,
      });
      return;
    }

    try {
      setPinStatus((prev) => ({ ...prev, loading: true }));
      const { data } = await api.get(`/locations/check-pin/${cleaned}`);
      if (data.serviceable && data.area) {
        setCity(data.area.city);
        setStateName(data.area.state);
      }
      setPinStatus({
        checked: true,
        serviceable: Boolean(data.serviceable),
        message: data.message,
        loading: false,
      });
    } catch (err) {
      setPinStatus({
        checked: true,
        serviceable: false,
        message: err.response?.data?.message || 'Unable to verify PIN code.',
        loading: false,
      });
    }
  };

  const evaluatedSlots = useMemo(() => {
    const cutoff = getIstCutoff(30);
    return slots.map((s) => {
      const remainingSpots = Math.max(0, s.capacity - s.bookedCount);
      const isFull = remainingSpots === 0;
      const isPastCutoff =
        s.date < cutoff.dateStr ||
        (s.date === cutoff.dateStr && s.startTime <= cutoff.timeStr);
      const isAlreadyBooked = Boolean(s.isAlreadyBooked);
      const isBookable = !isFull && !isPastCutoff && !isAlreadyBooked;

      let statusLabel = `${remainingSpots} ${remainingSpots === 1 ? 'spot' : 'spots'} available`;
      if (isAlreadyBooked) statusLabel = 'Already Booked';
      else if (isFull) statusLabel = 'Full';
      else if (isPastCutoff) statusLabel = 'Booking Closed (<30m)';

      return {
        ...s,
        remainingSpots,
        isFull,
        isPastCutoff,
        isAlreadyBooked,
        isBookable,
        statusLabel,
      };
    });
  }, [slots, nowTick]);

  const uniqueDates = useMemo(
    () => [...new Set(evaluatedSlots.map((s) => s.date))],
    [evaluatedSlots]
  );

  const slotsForDate = useMemo(
    () => evaluatedSlots.filter((s) => s.date === selectedDate),
    [evaluatedSlots, selectedDate]
  );

  const selectedSlot = useMemo(
    () => evaluatedSlots.find((s) => s._id === selectedSlotId),
    [evaluatedSlots, selectedSlotId]
  );

  const buildPayload = () => ({
    serviceId: selectedServiceId,
    slotId: selectedSlotId,
    sessionMode,
    ...(sessionMode === 'HOME'
      ? {
          homeAddress: {
            addressLine: addressLine.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pinCode: pinCode.trim(),
          },
        }
      : {}),
    ...(sessionMode === 'CENTER' ? { centerId: selectedCenterId } : {}),
    notes,
  });

  const handleCodBooking = async () => {
    const { data } = await api.post('/bookings', {
      ...buildPayload(),
      paymentMethod: 'COD',
    });
    setConfirmedResult({ booking: data.booking, paymentId: null });
  };

  const handlePrepaidRazorpay = async () => {
    const scriptReady = await loadRazorpayScript();
    if (!scriptReady || !window.Razorpay) {
      throw new Error('Razorpay Checkout SDK could not be loaded. Check your internet connection.');
    }

    const { data } = await api.post('/payments/create-order', buildPayload());
    const { order, razorpayKeyId, booking } = data;

    await new Promise((resolve, reject) => {
      const options = {
        key: razorpayKeyId,
        amount: order.amount,
        currency: order.currency,
        name: 'ElderWell',
        description: `${selectedService?.name || 'Wellness'} (${formatSessionMode(sessionMode)})`,
        order_id: order.id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#059669' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId: booking._id,
            });
            setConfirmedResult({
              booking: verifyRes.data.booking,
              paymentId: response.razorpay_payment_id,
            });
            resolve();
          } catch (verifyErr) {
            reject(
              new Error(
                verifyErr.response?.data?.message || 'Payment verification failed on server.'
              )
            );
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await api.post('/payments/fail', {
                bookingId: booking._id,
                reason: 'Checkout closed by user before completing payment',
              });
            } catch {
              // ignore
            }
            reject(new Error('Payment checkout was closed before completion.'));
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (failResp) => {
        try {
          await api.post('/payments/fail', {
            bookingId: booking._id,
            reason: failResp.error?.description || 'Razorpay payment failed',
          });
        } catch {
          // ignore
        }
        reject(new Error(failResp.error?.description || 'Payment declined by bank simulator.'));
      });
      rzp.open();
    });
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setError('');
    setPaymentAlert(null);

    if (!selectedServiceId || !sessionMode || !selectedSlotId || !selectedSlot?.isBookable) {
      setError('Please select a service, session mode, and an available time slot.');
      return;
    }

    if (sessionMode === 'HOME') {
      if (!pinStatus.checked || !pinStatus.serviceable) {
        setError('Please verify an eligible 6-digit PIN code for Home Visit.');
        return;
      }
      if (addressLine.trim().length < 5) {
        setError('Please enter your complete home address.');
        return;
      }
    }

    if (sessionMode === 'CENTER' && !selectedCenterId) {
      setError('Please select a wellness center.');
      return;
    }

    try {
      setSubmitting(true);
      if (paymentMethod === 'COD') {
        await handleCodBooking();
      } else {
        await handlePrepaidRazorpay();
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Booking could not be completed.';
      if (paymentMethod === 'PREPAID') {
        setPaymentAlert({ type: 'failed', message: msg });
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingServices) return <LoadingSpinner message="Loading booking wizard..." />;

  if (confirmedResult?.booking) {
    const { booking: b, paymentId } = confirmedResult;
    return (
      <div className="max-w-2xl mx-auto rounded-2xl bg-white border border-emerald-200 p-8 shadow-md text-center animate-scale-in">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-primary mb-5">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <span className="inline-block rounded-full bg-emerald-100 text-emerald-800 px-3.5 py-1 text-xs font-bold uppercase tracking-wider mb-3">
          {b.paymentStatus === 'PAID' ? 'Payment Successful' : 'COD Booking Confirmed'}
        </span>
        <h1 className="text-3xl font-bold text-ink">Appointment Confirmed!</h1>
        <p className="mt-2 text-base text-ink-muted">
          Your {formatSessionMode(b.sessionMode)} has been scheduled.
        </p>

        <div className="mt-6 rounded-xl bg-surface border border-slate-200 p-5 text-left space-y-2.5 text-base">
          <p><strong>Booking ID:</strong> {b.bookingId}</p>
          {paymentId && (
            <p><strong>Transaction ID:</strong> <span className="font-mono text-sm">{paymentId}</span></p>
          )}
          <p><strong>Service:</strong> {b.service?.name}</p>
          <p><strong>Session Mode:</strong> {formatSessionMode(b.sessionMode)}</p>
          {b.sessionMode === 'HOME' && b.homeAddress?.pinCode && (
            <p>
              <strong>Home Address:</strong> {b.homeAddress.addressLine}, {b.homeAddress.city} ({b.homeAddress.pinCode})
            </p>
          )}
          {b.sessionMode === 'CENTER' && (b.centerDetails?.name || b.center?.name) && (
            <p>
              <strong>Wellness Center:</strong> {b.centerDetails?.name || b.center?.name} —{' '}
              {b.centerDetails?.city || b.center?.city}
            </p>
          )}
          <p><strong>Date:</strong> {formatDate(b.appointmentDate)}</p>
          <p>
            <strong>Time:</strong> {formatTime(b.startTime)} - {formatTime(b.endTime)}
          </p>
          <p><strong>Amount:</strong> {formatCurrency(b.amount)}</p>
          <p>
            <strong>Payment:</strong> {b.paymentMethod} ({b.paymentStatus})
          </p>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
          <button
            type="button"
            onClick={() => downloadBookingReceipt({ booking: b, user, transactionId: paymentId })}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-secondary px-6 py-3.5 text-base font-semibold text-white hover:bg-secondary-hover transition"
          >
            <FileDown className="w-5 h-5" />
            Download PDF Receipt
          </button>
          <Link
            to="/dashboard/bookings"
            className="rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-white hover:bg-primary-hover transition"
          >
            View My Bookings
          </Link>
        </div>
      </div>
    );
  }

  const allowedModes = selectedService?.availableModes?.length
    ? selectedService.availableModes
    : ['ONLINE'];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Book Wellness Appointment</h1>
          <p className="mt-1 text-base text-ink-muted">
            Choose your service, session mode (Home / Center / Online), slot, and payment method.
          </p>
        </div>
        <Link
          to="/dashboard/services"
          className="hidden sm:inline-flex items-center gap-1.5 text-base font-semibold text-ink-muted hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          All Services
        </Link>
      </div>

      <ErrorMessage message={error} />

      {paymentAlert?.type === 'failed' && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-scale-in">
          <div className="flex items-start gap-3">
            <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-base font-bold text-red-900">Payment Unsuccessful</p>
              <p className="text-sm text-red-700 mt-0.5">{paymentAlert.message}</p>
            </div>
          </div>
          {sessionMode !== 'ONLINE' && (
            <button
              type="button"
              onClick={() => {
                setPaymentMethod('COD');
                setPaymentAlert(null);
              }}
              className="rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 shrink-0"
            >
              Switch to Cash on Delivery
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleConfirmBooking} className="space-y-6">
        {/* 1. Service */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-ink mb-4">1. Select Wellness Service</h2>
          <select
            value={selectedServiceId}
            onChange={(e) => setSelectedServiceId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-4 py-3.5 text-base bg-white focus:border-primary focus:outline-none"
          >
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.duration} mins) — {formatCurrency(s.price)}
              </option>
            ))}
          </select>
        </div>

        {/* 2. Session Mode */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-bold text-ink">2. Choose Session Mode</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {allowedModes.map((m) => {
              const meta = MODE_META[m];
              const Icon = meta.icon;
              const active = sessionMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSessionMode(m)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-primary bg-primary-light ring-2 ring-primary/30'
                      : 'border-slate-200 hover:border-primary'
                  }`}
                >
                  <Icon className={`w-6 h-6 mb-2 ${active ? 'text-primary' : 'text-ink-muted'}`} />
                  <p className="text-base font-bold text-ink">{meta.label}</p>
                  <p className="text-xs text-ink-muted mt-0.5">{meta.desc}</p>
                </button>
              );
            })}
          </div>

          {/* 3. Mode-specific location check */}
          {sessionMode === 'HOME' && (
            <div className="rounded-xl bg-surface border border-slate-200 p-5 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold text-ink">
                <MapPin className="w-5 h-5 text-primary" />
                <span>Home Visit Serviceability &amp; Address</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value.replace(/\D/g, ''));
                    setPinStatus({ checked: false, serviceable: false, message: '', loading: false });
                  }}
                  placeholder="Enter 6-digit PIN code (e.g. 751012)"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base"
                />
                <button
                  type="button"
                  onClick={handleCheckPin}
                  disabled={pinStatus.loading}
                  className="rounded-xl bg-secondary px-5 py-3 text-base font-semibold text-white hover:bg-secondary-hover transition disabled:opacity-60"
                >
                  {pinStatus.loading ? 'Checking...' : 'Check PIN Code'}
                </button>
              </div>

              {pinStatus.checked && (
                <div
                  className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                    pinStatus.serviceable
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {pinStatus.message}
                </div>
              )}

              {pinStatus.serviceable && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-ink mb-1">
                      Complete Home Address *
                    </label>
                    <input
                      type="text"
                      value={addressLine}
                      onChange={(e) => setAddressLine(e.target.value)}
                      placeholder="House/Flat No, Street, Landmark"
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-ink mb-1">City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-base"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-ink mb-1">State</label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-base"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {sessionMode === 'CENTER' && (
            <div className="rounded-xl bg-surface border border-slate-200 p-5 space-y-3">
              <label className="block text-base font-bold text-ink">
                Select Wellness Center *
              </label>
              <select
                value={selectedCenterId}
                onChange={(e) => setSelectedCenterId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base"
              >
                {centers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} — {c.address}, {c.city} ({c.pinCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          {sessionMode === 'ONLINE' && (
            <div className="rounded-xl bg-sky-50 border border-sky-200 p-4 text-sm text-sky-900">
              <strong>Online Session Selected:</strong> No physical address or PIN code required.
              Available across all cities and villages.
            </div>
          )}
        </div>

        {/* 4. Date & Slots */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">
              3. Choose Date &amp; Time Slot ({formatSessionMode(sessionMode)})
            </h2>
            <span className="text-xs font-medium text-ink-muted">
              Bookings close 30 mins before start (IST)
            </span>
          </div>

          {loadingSlots ? (
            <LoadingSpinner message="Checking mode-specific slots..." />
          ) : evaluatedSlots.length === 0 ? (
            <p className="text-base text-ink-muted">
              No upcoming {formatSessionMode(sessionMode)} slots available right now.
            </p>
          ) : (
            <>
              <div>
                <p className="text-sm font-semibold text-ink-muted mb-2.5">
                  Select Date (Next {uniqueDates.length} Days Available)
                </p>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {uniqueDates.map((d) => {
                    const tile = formatDayTile(d);
                    const isSelected = selectedDate === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          setSelectedDate(d);
                          setSelectedSlotId('');
                        }}
                        className={`min-w-[88px] rounded-2xl px-4 py-3 text-center border transition-all shrink-0 ${
                          isSelected
                            ? 'bg-primary text-white border-primary shadow-md scale-[1.02]'
                            : 'bg-white text-ink border-slate-300 hover:border-primary hover:bg-primary-light/40'
                        }`}
                      >
                        <p className={`text-[10px] font-bold tracking-wider ${isSelected ? 'text-emerald-100' : 'text-ink-muted'}`}>
                          {tile.topLabel}
                        </p>
                        <p className="text-2xl font-bold leading-tight my-0.5">{tile.dayNum}</p>
                        <p className={`text-xs font-semibold ${isSelected ? 'text-emerald-100' : 'text-ink-muted'}`}>
                          {tile.month}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-ink-muted mb-2.5">Time Slots</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {slotsForDate.map((slot) => {
                    const active = selectedSlotId === slot._id && slot.isBookable;
                    return (
                      <button
                        key={slot._id}
                        type="button"
                        disabled={!slot.isBookable}
                        onClick={() => setSelectedSlotId(slot._id)}
                        className={`rounded-xl p-4 text-left border transition ${
                          !slot.isBookable
                            ? 'border-slate-200 bg-slate-100 opacity-70 cursor-not-allowed'
                            : active
                            ? 'border-primary bg-primary-light ring-2 ring-primary/30'
                            : 'border-slate-200 bg-white hover:border-primary'
                        }`}
                      >
                        <p className="text-base font-bold text-ink">
                          {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                        </p>
                        <p
                          className={`text-xs font-semibold mt-1 ${
                            slot.isAlreadyBooked
                              ? 'text-teal-700'
                              : slot.isFull || slot.isPastCutoff
                              ? 'text-amber-700'
                              : 'text-primary'
                          }`}
                        >
                          {slot.statusLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-semibold text-ink-muted mb-1.5">
              Care Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any mobility assistance or instructions..."
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {/* 5. Eligible Payment Methods */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-ink">4. Select Payment Method</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setPaymentMethod('PREPAID')}
              className={`rounded-xl border p-5 text-left transition ${
                paymentMethod === 'PREPAID'
                  ? 'border-primary bg-primary-light ring-2 ring-primary/30'
                  : 'border-slate-200 hover:border-primary'
              }`}
            >
              <div className="flex items-center gap-3">
                <CreditCard className="w-6 h-6 text-primary" />
                <div>
                  <p className="text-base font-bold text-ink">Pay Online (Razorpay Test Mode)</p>
                  <p className="text-sm text-ink-muted">UPI ID, Netbanking, Card — Eligible for all modes</p>
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={sessionMode === 'ONLINE'}
              onClick={() => setPaymentMethod('COD')}
              className={`rounded-xl border p-5 text-left transition ${
                sessionMode === 'ONLINE'
                  ? 'border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed'
                  : paymentMethod === 'COD'
                  ? 'border-primary bg-primary-light ring-2 ring-primary/30'
                  : 'border-slate-200 hover:border-primary'
              }`}
            >
              <div className="flex items-center gap-3">
                <Banknote className="w-6 h-6 text-secondary" />
                <div>
                  <p className="text-base font-bold text-ink">Cash on Delivery (COD)</p>
                  <p className="text-sm text-ink-muted">
                    {sessionMode === 'ONLINE'
                      ? 'Not available for Online sessions'
                      : 'Pay directly during your Home or Center visit'}
                  </p>
                </div>
              </div>
            </button>
          </div>

          {paymentMethod === 'PREPAID' && (
            <div className="rounded-xl border border-teal-200 bg-secondary-light p-4 flex items-start gap-3 text-sm text-slate-700">
              <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-ink">Razorpay Demo Test Instructions (Free):</p>
                <p className="mt-0.5">
                  Use <strong>UPI → success@razorpay</strong> (or <strong>failure@razorpay</strong>), or{' '}
                  <strong>Netbanking → Success</strong>.
                </p>
              </div>
            </div>
          )}

          {selectedSlot && selectedService && (
            <div className="rounded-xl bg-surface border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-sm text-ink-muted">
                <strong className="text-ink">{formatSessionMode(sessionMode)}</strong> &bull;{' '}
                <strong className="text-ink">{formatDate(selectedSlot.date)}</strong> at{' '}
                <strong className="text-ink">{formatTime(selectedSlot.startTime)}</strong>
              </div>
              <div className="text-lg font-bold text-primary">
                Total: {formatCurrency(selectedService.price)}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={
              submitting ||
              !selectedSlot?.isBookable ||
              (sessionMode === 'HOME' && !pinStatus.serviceable)
            }
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-lg font-semibold text-white hover:bg-primary-hover transition disabled:opacity-50"
          >
            <CalendarCheck className="w-5 h-5" />
            {submitting
              ? 'Processing Booking...'
              : paymentMethod === 'PREPAID'
              ? 'Proceed to Razorpay Checkout'
              : 'Confirm COD Appointment'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BookAppointmentPage;