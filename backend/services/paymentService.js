const Razorpay = require('razorpay');
const crypto = require('crypto');

const getRazorpayInstance = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (
    !keyId ||
    !keySecret ||
    keyId.includes('your_key_id') ||
    keySecret.includes('your_razorpay')
  ) {
    throw new Error(
      'Razorpay Test Mode keys are not configured. Add RAZORPAY_KEY_ID (rzp_test_...) and RAZORPAY_KEY_SECRET in backend/.env, or select Cash on Delivery (COD).'
    );
  }

  if (process.env.NODE_ENV !== 'production' && !keyId.startsWith('rzp_test_')) {
    throw new Error(
      'Only Razorpay Test Mode keys (starting with rzp_test_) are allowed in development.'
    );
  }

  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

const createRazorpayOrder = async ({ amountInRupees, receipt, notes = {} }) => {
  const razorpay = getRazorpayInstance();
  return razorpay.orders.create({
    amount: Math.round(Number(amountInRupees) * 100),
    currency: 'INR',
    receipt,
    notes,
  });
};

const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  if (!orderId || !paymentId || !signature || !process.env.RAZORPAY_KEY_SECRET) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET.trim())
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

const verifyWebhookSignature = (rawBodyBuffer, receivedSignature) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret || !receivedSignature) return false;

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(String(receivedSignature), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

module.exports = {
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
};