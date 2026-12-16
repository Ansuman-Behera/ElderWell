const dns = require('dns').promises;
const disposableList = require('disposable-email-domains');

const BOOKING_CUTOFF_MINUTES = 30;

const DISPOSABLE_DOMAINS = new Set([
  ...disposableList,
  'mailinator.com',
  'yopmail.com',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  'tempmailo.com',
  'mail.tm',
  '1secmail.com',
  '1secmail.org',
  '1secmail.net',
  'guerrillamail.com',
  '10minutemail.com',
  'tmailor.com',
  'emailfake.com',
  'gmeenramy.com',
]);

const TRUSTED_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'yahoo.com',
  'yahoo.in',
  'yahoo.co.in',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'zohomail.in',
  'rediffmail.com',
  'aol.com',
  'gmx.com',
]);

const SUSPICIOUS_MX_KEYWORDS = [
  'tempmail',
  'temp-mail',
  'mailinator',
  'yopmail',
  'guerrillamail',
  'trashmail',
  '1secmail',
  'mail.tm',
  'fexpost',
  'maildrop',
  'dispostable',
  'throwaway',
  'mohmal',
  'burnermail',
];

const isValidName = (name) => {
  const cleaned = String(name || '').trim();
  return /^[A-Za-z][A-Za-z\s.'-]{1,78}[A-Za-z.]$/.test(cleaned);
};

const isValidEmail = (email) => {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(cleaned)) return false;
  if (cleaned.includes('..')) return false;
  const domain = cleaned.split('@')[1];
  if (DISPOSABLE_DOMAINS.has(domain)) return false;
  if (SUSPICIOUS_MX_KEYWORDS.some((kw) => domain.includes(kw))) return false;
  return true;
};

const isTrustedRegistrationEmail = (email) => {
  if (!isValidEmail(email)) return false;
  if (process.env.STRICT_TRUSTED_EMAIL_ONLY === 'false') return true;
  const domain = String(email || '').trim().toLowerCase().split('@')[1];
  if (TRUSTED_EMAIL_DOMAINS.has(domain)) return true;
  if (/\.(edu|edu\.in|ac\.in|gov\.in|nic\.in)$/.test(domain)) return true;
  return false;
};

const hasValidEmailMx = async (email) => {
  try {
    const domain = String(email || '').trim().toLowerCase().split('@')[1];
    if (!domain) return false;
    if (DISPOSABLE_DOMAINS.has(domain)) return false;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(
        `https://open.kickbox.com/v1/disposable/${encodeURIComponent(domain)}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        if (data?.disposable === true) return false;
      }
    } catch {
      // Fall back to DNS MX check
    }

    const records = await dns.resolveMx(domain);
    if (!Array.isArray(records) || records.length === 0) return false;

    const mxHosts = records.map((r) => String(r.exchange || '').toLowerCase());
    if (mxHosts.some((host) => SUSPICIOUS_MX_KEYWORDS.some((kw) => host.includes(kw)))) {
      return false;
    }
    return true;
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'ESERVFAIL') {
      return false;
    }
    return true;
  }
};

const isValidPhone = (phone) => {
  const digits = String(phone || '').replace(/[\s+\-()]/g, '');
  if (!/^\d{10,15}$/.test(digits)) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  if (digits === '1234567890' || digits === '0123456789') return false;
  return true;
};

const isStrongPassword = (password) => {
  const str = String(password || '');
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(str);
};

const isValidDateStr = (dateStr) => /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''));

const isValidTimeStr = (timeStr) =>
  /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(timeStr || ''));

const getIstNow = (offsetMinutes = 0) => {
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

const getTodayDateStr = () => getIstNow(0).dateStr;
const getCurrentTimeStr = () => getIstNow(0).timeStr;

const isSlotBookable = (dateStr, startTimeStr, cutoffMinutes = BOOKING_CUTOFF_MINUTES) => {
  const { dateStr: cutoffDate, timeStr: cutoffTime } = getIstNow(cutoffMinutes);
  if (dateStr > cutoffDate) return true;
  if (dateStr === cutoffDate && startTimeStr > cutoffTime) return true;
  return false;
};

const getFutureSlotCondition = (cutoffMinutes = 0) => {
  const { dateStr: refDate, timeStr: refTime } = getIstNow(cutoffMinutes);
  return {
    $or: [
      { date: { $gt: refDate } },
      { date: refDate, startTime: { $gt: refTime } },
    ],
  };
};

const getBookableSlotCondition = () => getFutureSlotCondition(BOOKING_CUTOFF_MINUTES);

module.exports = {
  BOOKING_CUTOFF_MINUTES,
  isValidName,
  isValidEmail,
  isTrustedRegistrationEmail,
  hasValidEmailMx,
  isValidPhone,
  isStrongPassword,
  isValidDateStr,
  isValidTimeStr,
  getIstNow,
  getTodayDateStr,
  getCurrentTimeStr,
  isSlotBookable,
  getFutureSlotCondition,
  getBookableSlotCondition,
};