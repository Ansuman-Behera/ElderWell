const nodemailer = require('nodemailer');

const getSmtpConfig = () => {
  const host = (process.env.EMAIL_HOST || process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 587);
  const secure =
    process.env.EMAIL_SECURE !== undefined
      ? process.env.EMAIL_SECURE === 'true'
      : port === 465;
  const user = (process.env.EMAIL_USER || process.env.SMTP_USER || '').trim();
  const pass = (process.env.EMAIL_PASS || process.env.SMTP_PASS || '').replace(/\s+/g, '');
  return { host, port, secure, user, pass };
};

const createTransporter = async () => {
  const { host, port, secure, user, pass } = getSmtpConfig();

  if (
    host &&
    user &&
    pass &&
    !user.includes('your-email') &&
    !user.includes('your_gmail') &&
    !pass.includes('your16char')
  ) {
    return {
      mode: 'smtp',
      senderEmail: user,
      transporter: nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
      }),
    };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Email SMTP credentials are not configured on the server.');
  }

  const testAccount = await nodemailer.createTestAccount();
  return {
    mode: 'ethereal',
    senderEmail: testAccount.user,
    transporter: nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    }),
  };
};

const buildCleanEmailHtml = ({ title, greeting, intro, otp }) => `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1e293b;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:32px;">
    <p style="margin:0 0 18px;font-size:18px;font-weight:700;color:#059669;">ElderWell</p>
    <h2 style="margin:0 0 12px;font-size:20px;color:#1e293b;">${title}</h2>
    <p style="margin:0 0 10px;font-size:15px;color:#334155;">${greeting}</p>
    <p style="margin:0 0 22px;font-size:15px;color:#475569;line-height:1.6;">${intro}</p>
    <div style="background:#f1f5f9;border-radius:10px;padding:16px;text-align:center;margin-bottom:22px;">
      <span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#0f172a;">${otp}</span>
    </div>
    <p style="margin:0 0 8px;font-size:14px;color:#475569;">
      This verification code expires in 5 minutes. Please do not share this code with anyone.
    </p>
    <p style="margin:20px 0 0;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8;">
      ElderWell Senior Care &bull; If you did not request this, you can safely ignore this email.
    </p>
  </div>
</body>
</html>
`;

const sendOtpEmail = async ({ toEmail, name, otp, purpose }) => {
  const { mode, senderEmail, transporter } = await createTransporter();
  const isReset = purpose === 'password_reset';
  const timeTag = new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });
  const subject = isReset
    ? `ElderWell password reset code (${timeTag})`
    : `ElderWell email verification code (${timeTag})`;

  const html = buildCleanEmailHtml({
    title: isReset ? 'Password Reset Code' : 'Confirm Your Email Address',
    greeting: `Hi ${name || 'there'},`,
    intro: isReset
      ? 'Enter the 6-digit code below to reset your ElderWell password:'
      : 'Enter the 6-digit code below to complete your ElderWell registration:',
    otp,
  });

  const info = await transporter.sendMail({
    from: `"ElderWell" <${senderEmail}>`,
    replyTo: senderEmail,
    to: toEmail,
    subject,
    text: `Hi ${name || 'there'},\n\nYour ElderWell verification code is: ${otp}\n\nThis code expires in 5 minutes.`,
    html,
  });

  if (mode === 'smtp') {
    console.log("[Email] Real SMTP delivered:", { to: toEmail, purpose, accepted: info.accepted, messageId: info.messageId });
  } else {
    console.log(`[Email] Ethereal preview URL: ${nodemailer.getTestMessageUrl(info)}`);
  }
};

const sendBookingNotificationEmail = async ({
  toEmail,
  name,
  booking,
  serviceName,
  action = 'confirmed',
}) => {
  try {
    const { mode, senderEmail, transporter } = await createTransporter();
    const titles = {
      confirmed: 'Appointment Confirmed',
      rescheduled: 'Appointment Rescheduled',
      cancelled: 'Appointment Cancelled',
      completed: 'Appointment Completed — Thank You!',
    };
    const title = titles[action] || 'Appointment Update';

    const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1e293b;">
  <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:32px;">
    <p style="margin:0 0 14px;font-size:18px;font-weight:700;color:#059669;">ElderWell</p>
    <h2 style="margin:0 0 12px;font-size:20px;color:#1e293b;">${title}</h2>
    <p style="margin:0 0 18px;font-size:15px;color:#475569;">Hi ${name || 'Member'}, here are your updated appointment details:</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;font-size:14px;line-height:1.7;">
      <div><strong>Booking ID:</strong> ${booking.bookingId}</div>
      <div><strong>Service:</strong> ${serviceName}</div>
      <div><strong>Date:</strong> ${booking.appointmentDate}</div>
      <div><strong>Time:</strong> ${booking.startTime} - ${booking.endTime}</div>
      <div><strong>Amount:</strong> ₹${booking.amount} (${booking.paymentMethod} &bull; ${booking.paymentStatus})</div>
      <div><strong>Status:</strong> ${booking.bookingStatus}</div>
    </div>
    <p style="margin:20px 0 0;font-size:12px;color:#64748b;">
      ElderWell Care Helpline: +91 1800-200-4500 &bull; care@elderwell.in
    </p>
  </div>
</body>
</html>`;

    const info = await transporter.sendMail({
      from: `"ElderWell" <${senderEmail}>`,
      replyTo: senderEmail,
      to: toEmail,
      subject: `ElderWell — ${title} (${booking.bookingId})`,
      text: `${title}\nBooking ID: ${booking.bookingId}\nService: ${serviceName}\nDate: ${booking.appointmentDate} (${booking.startTime}-${booking.endTime})\nStatus: ${booking.bookingStatus}`,
      html,
    });

    if (mode === 'smtp') {
      console.log(`[Email] Booking ${action} email sent to ${toEmail}`);
    } else {
      console.log(`[Email] Booking ${action} preview: ${nodemailer.getTestMessageUrl(info)}`);
    }
  } catch (err) {
    console.warn(`[Email] Non-blocking notification error: ${err.message}`);
  }
};

const sendMagicLinkEmail = async ({ toEmail, name, magicUrl }) => {
  const { mode, senderEmail, transporter } = await createTransporter();
  const info = await transporter.sendMail({
    from: `"ElderWell" <${senderEmail}>`,
    to: toEmail,
    subject: 'ElderWell sign-in link',
    text: `Hi ${name || 'there'},\n\nSign in to ElderWell: ${magicUrl}`,
  });
  if (mode === 'ethereal') {
    console.log(`[Email] Ethereal URL: ${nodemailer.getTestMessageUrl(info)}`);
  }
};

const sendAdminContactAlertEmail = async ({ contactMessage }) => {
  try {
    const { mode, senderEmail, transporter } = await createTransporter();
    const adminRecipient = (
      process.env.ADMIN_EMAIL ||
      process.env.EMAIL_USER ||
      process.env.SMTP_USER ||
      ''
    ).trim();

    if (!adminRecipient) return;

    const info = await transporter.sendMail({
      from: `"ElderWell Contact" <${senderEmail}>`,
      replyTo: contactMessage.email,
      to: adminRecipient,
      subject: `New ElderWell Contact Inquiry: ${contactMessage.subject}`,
      text: `From: ${contactMessage.name} (${contactMessage.email})\nPhone: ${
        contactMessage.phone || 'N/A'
      }\nSubject: ${contactMessage.subject}\n\nMessage:\n${contactMessage.message}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <p style="color:#059669;font-weight:700;font-size:18px;margin:0 0 12px;">ElderWell — New Contact Message</p>
          <p style="margin:4px 0;"><strong>Name:</strong> ${contactMessage.name}</p>
          <p style="margin:4px 0;"><strong>Email:</strong> ${contactMessage.email}</p>
          <p style="margin:4px 0;"><strong>Phone:</strong> ${contactMessage.phone || 'N/A'}</p>
          <p style="margin:4px 0;"><strong>Subject:</strong> ${contactMessage.subject}</p>
          <div style="margin-top:16px;padding:14px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
            ${String(contactMessage.message).replace(/\n/g, '<br/>')}
          </div>
        </div>
      `,
    });

    if (mode === 'smtp') {
      console.log(`[Email] Contact inquiry alert sent to ${adminRecipient}`);
    } else {
      console.log(`[Email] Contact alert preview: ${nodemailer.getTestMessageUrl(info)}`);
    }
  } catch (err) {
    console.warn(`[Email] Non-blocking contact alert error: ${err.message}`);
  }
};

const sendAppointmentReminderEmail = async ({
  toEmail,
  name,
  booking,
  serviceName,
  timeframeLabel,
}) => {
  try {
    const { mode, senderEmail, transporter } = await createTransporter();
    const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1e293b;">
  <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:32px;">
    <p style="margin:0 0 14px;font-size:18px;font-weight:700;color:#059669;">ElderWell Reminder</p>
    <h2 style="margin:0 0 12px;font-size:20px;color:#1e293b;">Your Session Is ${timeframeLabel}</h2>
    <p style="margin:0 0 18px;font-size:15px;color:#475569;">Hi ${name || 'Member'}, this is a friendly reminder for your upcoming ElderWell appointment:</p>
    <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:16px;font-size:14px;line-height:1.7;">
      <div><strong>Booking ID:</strong> ${booking.bookingId}</div>
      <div><strong>Service:</strong> ${serviceName}</div>
      <div><strong>Mode:</strong> ${booking.sessionMode || 'ONLINE'}</div>
      <div><strong>Date:</strong> ${booking.appointmentDate}</div>
      <div><strong>Time:</strong> ${booking.startTime} - ${booking.endTime}</div>
    </div>
    <p style="margin:20px 0 0;font-size:12px;color:#64748b;">
      Need to reschedule? Open My Dashboard &rarr; Upcoming Bookings. Helpline: +91 1800-200-4500.
    </p>
  </div>
</body>
</html>`;

    const info = await transporter.sendMail({
      from: `"ElderWell" <${senderEmail}>`,
      replyTo: senderEmail,
      to: toEmail,
      subject: `ElderWell Reminder: ${serviceName} (${timeframeLabel})`,
      text: `Hi ${name || 'Member'}, reminder for ${serviceName} on ${booking.appointmentDate} at ${booking.startTime}. Booking ID: ${booking.bookingId}`,
      html,
    });

    if (mode === 'smtp') {
      console.log('[Email] Reminder sent to', toEmail, booking.bookingId);
    } else {
      console.log('[Email] Reminder preview:', nodemailer.getTestMessageUrl(info));
    }
  } catch (err) {
    console.warn('[Email] Non-blocking reminder error:', err.message);
  }
};

module.exports = {
  sendOtpEmail,
  sendBookingNotificationEmail,
  sendMagicLinkEmail,
  sendAdminContactAlertEmail,
  sendAppointmentReminderEmail,
};