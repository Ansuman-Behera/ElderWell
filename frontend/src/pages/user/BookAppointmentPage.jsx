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
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate, formatTime } from '../../utils/formatters';
import { loadRazorpayScript } from '../../utils/loadRazorpay';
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
  const tomorrowParts = getIstCutoff(24 * 60).dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = dt.toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase();
  const month = dt.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase();

  let topLabel = weekday;
  if (dateStr === todayStr) topLabel = 'TODAY';
  else if (dateStr === tomorrowParts) topLabel = 'TOMORROW';

  return { topLabel, dayNum: String(d).padStart(2, '0'), month };
};

const BookAppointmentPage = () => {
  const { serviceId: paramServiceId } = useParams();
  const [searchParams] = useSearchParams();
  const initialSlotId = searchParams.get('slotId') || '';
  const { user } = useAuth();

  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(paramServiceId || '');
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

  // Re-evaluate real-time 30-min IST cutoff every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const { data } = await api.get('/services');
        const list = data.services || [];
        setServices(list);
        if (!paramServiceId && list.length > 0) {
          setSelectedServiceId(list[0]._id);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load services');
      } finally {
        setLoadingServices(false);
      }
    };
    fetchServices();
  }, [paramServiceId]);

  useEffect(() => {
    if (!selectedServiceId) return;
    const fetchSlots = async () => {
      try {
        setLoadingSlots(true);
        setError('');
        const { data } = await api.get('/slots/available', {
          params: { serviceId: selectedServiceId },
        });
        const list = data.slots || [];
        setSlots(list);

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
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load appointment slots');
      } finally {
        setLoadingSlots(false);
      }
    };
    fetchSlots();
  }, [selectedServiceId, initialSlotId]);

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

  const selectedService = useMemo(
    () => services.find((s) => s._id === selectedServiceId),
    [services, selectedServiceId]
  );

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

  const handleCodBooking = async () => {
    const { data } = await api.post('/bookings', {
      serviceId: selectedServiceId,
      slotId: selectedSlotId,
      paymentMethod: 'COD',
      notes,
    });
    setConfirmedResult({ booking: data.booking, paymentId: null });
  };

  const handlePrepaidRazorpay = async () => {
    const scriptReady = await loadRazorpayScript();
    if (!scriptReady || !window.Razorpay) {
      throw new Error('Razorpay Checkout SDK could not be loaded. Check your internet connection.');
    }

    const { data } = await api.post('/payments/create-order', {
      serviceId: selectedServiceId,
      slotId: selectedSlotId,
      notes,
    });

    const { order, razorpayKeyId, booking } = data;

    await new Promise((resolve, reject) => {
      const options = {
        key: razorpayKeyId,
        amount: order.amount,
        currency: order.currency,
        name: 'ElderWell',
        description: selectedService?.name || 'Wellness Appointment',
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
              // ignore cleanup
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

    if (!selectedServiceId || !selectedSlotId || !selectedSlot?.isBookable) {
      setError('Please select a currently bookable time slot.');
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
          {b.paymentStatus === 'PAID'
            ? 'Your online payment was verified and your appointment is booked.'
            : 'Your appointment is booked. You can pay via Cash on Delivery at your session.'}
        </p>

        <div className="mt-6 rounded-xl bg-surface border border-slate-200 p-5 text-left space-y-2.5 text-base">
          <p><strong>Booking ID:</strong> {b.bookingId}</p>
          {paymentId && (
            <p><strong>Transaction ID:</strong> <span className="font-mono text-sm">{paymentId}</span></p>
          )}
          <p><strong>Service:</strong> {b.service?.name}</p>
          <p><strong>Date:</strong> {formatDate(b.appointmentDate)}</p>
          <p>
            <strong>Time:</strong> {formatTime(b.startTime)} - {formatTime(b.endTime)}
          </p>
          <p><strong>Amount:</strong> {formatCurrency(b.amount)}</p>
          <p>
            <strong>Payment:</strong> {b.paymentMethod} ({b.paymentStatus})
          </p>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
          <Link
            to="/dashboard/bookings"
            className="rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-white hover:bg-primary-hover transition"
          >
            View My Bookings
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmedResult(null);
              setSelectedSlotId('');
              setNotes('');
            }}
            className="rounded-xl border border-slate-300 px-6 py-3.5 text-base font-semibold text-ink hover:bg-slate-50 transition"
          >
            Book Another Session
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Book Wellness Appointment</h1>
          <p className="mt-1 text-base text-ink-muted">
            Select your service, preferred date &amp; time slot, and payment option.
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
        </div>
      )}

      <form onSubmit={handleConfirmBooking} className="space-y-6">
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

          {selectedService && (
            <div className="mt-4 rounded-xl bg-surface border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-secondary">{selectedService.category}</p>
                <p className="text-base font-bold text-ink">{selectedService.name}</p>
              </div>
              <div className="flex items-center gap-4 text-base">
                <span className="inline-flex items-center gap-1 text-ink-muted">
                  <Clock className="w-4 h-4 text-primary" /> {selectedService.duration} mins
                </span>
                <span className="text-xl font-bold text-primary">
                  {formatCurrency(selectedService.price)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">2. Choose Date &amp; Time Slot</h2>
            <span className="text-xs font-medium text-ink-muted">
              Bookings close 30 mins before session start (IST)
            </span>
          </div>

          {loadingSlots ? (
            <LoadingSpinner message="Checking live appointment slots..." />
          ) : evaluatedSlots.length === 0 ? (
            <p className="text-base text-ink-muted">
              No upcoming slots for this service right now. Please select another service.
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
                        <p
                          className={`text-[10px] font-bold tracking-wider ${
                            isSelected ? 'text-emerald-100' : 'text-ink-muted'
                          }`}
                        >
                          {tile.topLabel}
                        </p>
                        <p className="text-2xl font-bold leading-tight my-0.5">{tile.dayNum}</p>
                        <p
                          className={`text-xs font-semibold ${
                            isSelected ? 'text-emerald-100' : 'text-ink-muted'
                          }`}
                        >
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
              placeholder="Any mobility assistance, allergies, or preferred instructions..."
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-ink">3. Select Payment Method</h2>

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
                  <p className="text-sm text-ink-muted">UPI ID, Netbanking, Card — Instant receipt</p>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('COD')}
              className={`rounded-xl border p-5 text-left transition ${
                paymentMethod === 'COD'
                  ? 'border-primary bg-primary-light ring-2 ring-primary/30'
                  : 'border-slate-200 hover:border-primary'
              }`}
            >
              <div className="flex items-center gap-3">
                <Banknote className="w-6 h-6 text-secondary" />
                <div>
                  <p className="text-base font-bold text-ink">Cash on Delivery (COD)</p>
                  <p className="text-sm text-ink-muted">Pay directly at the time of your session</p>
                </div>
              </div>
            </button>
          </div>

          {paymentMethod === 'PREPAID' && (
            <div className="rounded-xl border border-teal-200 bg-secondary-light p-4 flex items-start gap-3 text-sm text-slate-700">
              <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-ink">Razorpay Demo Test Instructions (Free — No Real Money):</p>
                <p className="mt-0.5">
                  Do not scan the QR with a real phone app. Inside the popup, pick{' '}
                  <strong>UPI → UPI ID</strong> and enter <strong>success@razorpay</strong> (or{' '}
                  <strong>failure@razorpay</strong> to test failure), or pick{' '}
                  <strong>Netbanking → Success</strong>.
                </p>
              </div>
            </div>
          )}

          {selectedSlot && selectedService && (
            <div className="rounded-xl bg-surface border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-sm text-ink-muted">
                Selected: <strong className="text-ink">{formatDate(selectedSlot.date)}</strong> at{' '}
                <strong className="text-ink">{formatTime(selectedSlot.startTime)}</strong>
              </div>
              <div className="text-lg font-bold text-primary">
                Total: {formatCurrency(selectedService.price)}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedSlot?.isBookable}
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