const nodemailer = require('nodemailer');

const createTransporter = async () => {
  const host = (process.env.EMAIL_HOST || process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 587);
  const secure =
    process.env.EMAIL_SECURE !== undefined
      ? process.env.EMAIL_SECURE === 'true'
      : port === 465;
  const user = (process.env.EMAIL_USER || process.env.SMTP_USER || '').trim();
  // Strip accidental spaces from Google 16-char App Password
  const pass = (process.env.EMAIL_PASS || process.env.SMTP_PASS || '').replace(/\s+/g, '');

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
    transporter: nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    }),
  };
};

const getFromAddress = () =>
  (
    process.env.EMAIL_FROM ||
    process.env.SMTP_FROM ||
    process.env.EMAIL_USER ||
    process.env.SMTP_USER ||
    'ElderWell <no-reply@elderwell.in>'
  ).trim();

const buildOtpEmailHtml = ({ title, greeting, intro, otp }) => `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:540px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#059669;padding:22px 28px;color:#ffffff;">
              <h1 style="margin:0;font-size:22px;font-weight:700;">ElderWell</h1>
              <p style="margin:4px 0 0;font-size:13px;color:#d1fae5;">Senior Wellness &amp; Care Management Platform</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h2 style="margin:0 0 12px;font-size:20px;color:#1e293b;">${title}</h2>
              <p style="margin:0 0 12px;font-size:15px;color:#334155;">${greeting}</p>
              <p style="margin:0 0 22px;font-size:15px;color:#475569;line-height:1.6;">${intro}</p>
              <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:18px;text-align:center;margin-bottom:22px;">
                <span style="font-size:34px;font-weight:700;letter-spacing:8px;color:#059669;">${otp}</span>
              </div>
              <p style="margin:0 0 10px;font-size:14px;color:#334155;">
                <strong>Expiration Notice:</strong> This verification code is valid for <strong>5 minutes</strong>.
              </p>
              <p style="margin:0;font-size:13px;color:#dc2626;background:#fef2f2;padding:12px;border-radius:8px;">
                Security Warning: Never share this OTP with anyone. ElderWell staff will never ask for your verification code.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f1f5f9;padding:16px 28px;font-size:12px;color:#64748b;text-align:center;">
              &copy; ${new Date().getFullYear()} ElderWell &bull; If you did not request this email, you can safely ignore it.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const sendOtpEmail = async ({ toEmail, name, otp, purpose }) => {
  const { mode, transporter } = await createTransporter();
  const isReset = purpose === 'password_reset';
  const subject = isReset
    ? 'ElderWell — Password Reset Verification Code'
    : 'ElderWell — Complete Your Registration (Email OTP)';

  const html = buildOtpEmailHtml({
    title: isReset ? 'Reset Your Password' : 'Verify Your Email Address',
    greeting: `Hello ${name || 'Member'},`,
    intro: isReset
      ? 'We received a request to reset your ElderWell account password. Enter the 6-digit OTP below to continue:'
      : 'Thank you for creating an ElderWell account. Enter the 6-digit OTP below to verify your email and activate your account:',
    otp,
  });

  const info = await transporter.sendMail({
    from: getFromAddress(),
    to: toEmail,
    subject,
    text: `Hello ${name || 'Member'},\n\nYour ElderWell verification code is: ${otp}\n\nThis code expires in 5 minutes.`,
    html,
  });

  if (mode === 'smtp') {
    console.log(`[Email] Real SMTP email sent to ${toEmail} (${purpose})`);
  } else {
    console.log(`[Email] WARNING: Real Gmail SMTP not configured in .env. Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
  }
};

const sendMagicLinkEmail = async ({ toEmail, name, magicUrl }) => {
  const { mode, transporter } = await createTransporter();
  const info = await transporter.sendMail({
    from: getFromAddress(),
    to: toEmail,
    subject: 'ElderWell — Sign-In Link',
    text: `Sign in to ElderWell: ${magicUrl}`,
  });
  if (mode === 'ethereal') {
    console.log(`[Email] Ethereal URL: ${nodemailer.getTestMessageUrl(info)}`);
  }
};

module.exports = { sendOtpEmail, sendMagicLinkEmail };