const Booking = require('../models/Booking');
const { getIstNow } = require('../validators/inputValidators');
const { createUserNotification } = require('./notificationService');
const { sendAppointmentReminderEmail } = require('./emailService');

const runAppointmentReminders = async () => {
  try {
    const todayStr = getIstNow(0).dateStr;
    const tomorrowStr = getIstNow(24 * 60).dateStr;

    const upcoming = await Booking.find({
      bookingStatus: 'CONFIRMED',
      appointmentDate: { $in: [todayStr, tomorrowStr] },
      $or: [
        { reminder24hSent: false },
        { reminderTodaySent: false },
        { reminder2hSent: false },
      ],
    })
      .populate('user', 'name email')
      .populate('service', 'name');

    const nowMs = Date.now();

    for (const b of upcoming) {
      if (!b.user?.email || !b.appointmentDate || !b.startTime) continue;

      const startMs = new Date(`${b.appointmentDate}T${b.startTime}:00+05:30`).getTime();
      if (Number.isNaN(startMs)) continue;

      const hoursUntil = (startMs - nowMs) / (1000 * 60 * 60);
      if (hoursUntil <= 0) continue;

      const serviceName = b.service?.name || 'Wellness Session';

      // 1. Same-day Flipkart-style "Appointment Today!" notification & email
      if (b.appointmentDate === todayStr && !b.reminderTodaySent) {
        const claimedToday = await Booking.findOneAndUpdate(
          { _id: b._id, reminderTodaySent: false },
          { reminderTodaySent: true, reminder24hSent: true }
        );
        if (claimedToday) {
          await createUserNotification({
            userId: b.user._id,
            title: 'Appointment Today!',
            message: `Your ${serviceName} (${b.bookingId}) is scheduled TODAY at ${b.startTime}.`,
            type: 'REMINDER',
            link: '/dashboard/bookings',
          });
          await sendAppointmentReminderEmail({
            toEmail: b.user.email,
            name: b.user.name,
            booking: b,
            serviceName,
            timeframeLabel: 'Scheduled Today',
          });
        }
      }

      // 2. 2-hour urgent reminder
      if (hoursUntil <= 2 && !b.reminder2hSent) {
        const claimed2h = await Booking.findOneAndUpdate(
          { _id: b._id, reminder2hSent: false },
          { reminder2hSent: true, reminderTodaySent: true, reminder24hSent: true }
        );
        if (claimed2h) {
          await createUserNotification({
            userId: b.user._id,
            title: 'Starting Soon (Within 2 Hours)',
            message: `Get ready! ${serviceName} (${b.bookingId}) starts at ${b.startTime} today.`,
            type: 'REMINDER',
            link: '/dashboard/bookings',
          });
          await sendAppointmentReminderEmail({
            toEmail: b.user.email,
            name: b.user.name,
            booking: b,
            serviceName,
            timeframeLabel: 'Starting Within 2 Hours',
          });
        }
      } else if (hoursUntil > 2 && hoursUntil <= 24 && !b.reminder24hSent) {
        // 3. 24-hour / Tomorrow reminder
        const claimed24h = await Booking.findOneAndUpdate(
          { _id: b._id, reminder24hSent: false },
          { reminder24hSent: true }
        );
        if (claimed24h) {
          await createUserNotification({
            userId: b.user._id,
            title: 'Upcoming Appointment Tomorrow',
            message: `Reminder: ${serviceName} (${b.bookingId}) on ${b.appointmentDate} at ${b.startTime}.`,
            type: 'REMINDER',
            link: '/dashboard/bookings',
          });
          await sendAppointmentReminderEmail({
            toEmail: b.user.email,
            name: b.user.name,
            booking: b,
            serviceName,
            timeframeLabel: 'Scheduled Tomorrow',
          });
        }
      }
    }
  } catch (err) {
    console.warn('[ReminderScheduler] Check error:', err.message);
  }
};

const startReminderScheduler = () => {
  setTimeout(runAppointmentReminders, 10000);
  setInterval(runAppointmentReminders, 5 * 60 * 1000);
  console.log('Appointment Reminder Scheduler active (Today, 24h & 2h IST checks)');
};

module.exports = { startReminderScheduler, runAppointmentReminders };