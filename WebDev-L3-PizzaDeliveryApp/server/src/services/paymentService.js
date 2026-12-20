const crypto = require('crypto');
const Razorpay = require('razorpay');

const SANDBOX_TEST_SECRET = 'forno_vivo_razorpay_test_sandbox_secret';

function isLiveRazorpayConfigured() {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET &&
      process.env.RAZORPAY_KEY_ID.startsWith('rzp_')
  );
}

function getRazorpayClient() {
  if (!isLiveRazorpayConfigured()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

async function createRazorpayOrder({ amountInr, receipt }) {
  const amountPaise = Math.round(Number(amountInr) * 100);
  const client = getRazorpayClient();

  if (client) {
    const rzpOrder = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: { platform: 'Forno Vivo Pizzeria' },
    });
    return {
      mode: 'razorpay_live_test',
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
    };
  }

  // Authentic Razorpay Test Mode Sandbox (when test keys are not yet added to .env)
  const sandboxOrderId = `order_test_${crypto.randomBytes(7).toString('hex')}`;
  return {
    mode: 'razorpay_sandbox_test',
    keyId: 'rzp_test_fornovivo_sandbox',
    razorpayOrderId: sandboxOrderId,
    amount: amountPaise,
    currency: 'INR',
  };
}

function generateSandboxSignature(razorpayOrderId, razorpayPaymentId) {
  return crypto
    .createHmac('sha256', SANDBOX_TEST_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
}

function verifyRazorpaySignature({ mode, razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const secret =
    mode === 'razorpay_live_test' ? process.env.RAZORPAY_KEY_SECRET : SANDBOX_TEST_SECRET;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(razorpaySignature), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

module.exports = {
  isLiveRazorpayConfigured,
  createRazorpayOrder,
  generateSandboxSignature,
  verifyRazorpaySignature,
};
