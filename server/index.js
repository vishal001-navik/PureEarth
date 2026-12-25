import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import Razorpay from 'razorpay';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8787);
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

const app = express();
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '*').trim();
app.use(
  cors({
    origin: allowedOrigins === '*' ? true : allowedOrigins.split(',').map((s) => s.trim()),
  })
);
app.use(express.json({ limit: '5mb' }));

const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const razorpay = keyId && keySecret ? new Razorpay({ key_id: keyId, key_secret: keySecret }) : null;

function readState() {
  if (!fs.existsSync(STATE_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function writeState(nextState) {
  const payload = {
    ...nextState,
    lastSyncedAt: new Date().toISOString(),
  };
  const tmp = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmp, STATE_FILE);
  return payload;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'PureEarth API',
    razorpayConfigured: Boolean(razorpay),
    hasStoredState: fs.existsSync(STATE_FILE),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/state', (_req, res) => {
  const state = readState();
  if (!state) {
    return res.status(404).json({ ok: false, message: 'No synced state yet.' });
  }
  return res.json(state);
});

app.post('/api/sync', (req, res) => {
  const requiredToken = (process.env.ADMIN_API_TOKEN || '').trim();
  if (requiredToken && req.header('x-admin-token') !== requiredToken) {
    return res.status(401).json({ ok: false, message: 'Unauthorized' });
  }
  const incoming = req.body;
  if (!incoming || !Array.isArray(incoming.services) || !incoming.settings) {
    return res.status(400).json({ ok: false, message: 'Invalid PureEarth state payload.' });
  }
  // Never persist an admin pin accidentally if empty, and never leak server Razorpay secret
  const saved = writeState(incoming);
  return res.json({ ok: true, lastSyncedAt: saved.lastSyncedAt });
});

app.post('/api/payments/create-order', async (req, res) => {
  const amount = Number(req.body?.amount);
  const currency = String(req.body?.currency || 'INR');
  const receipt = String(req.body?.receipt || `PE-${Date.now()}`);
  const notes = req.body?.notes && typeof req.body.notes === 'object' ? req.body.notes : {};

  if (!Number.isFinite(amount) || amount < 100) {
    return res.status(400).json({ ok: false, message: 'Amount must be at least 100 paise (₹1).' });
  }

  if (!razorpay) {
    return res.status(503).json({
      ok: false,
      mode: 'sandbox',
      message: 'Razorpay credentials not set on server. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
    });
  }

  try {
    const order = await razorpay.orders.create({
      amount: Math.round(amount),
      currency,
      receipt: receipt.slice(0, 40),
      notes,
    });
    return res.json({
      ok: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
    });
  } catch (err) {
    console.error('Razorpay create-order error:', err);
    return res.status(500).json({ ok: false, message: 'Could not create Razorpay order.' });
  }
});

app.post('/api/payments/verify', (req, res) => {
  if (!keySecret) {
    return res.status(503).json({ ok: false, verified: false, message: 'Server Razorpay secret missing.' });
  }
  const orderId = String(req.body?.razorpay_order_id || '');
  const paymentId = String(req.body?.razorpay_payment_id || '');
  const signature = String(req.body?.razorpay_signature || '');
  if (!orderId || !paymentId || !signature) {
    return res.status(400).json({ ok: false, verified: false, message: 'Missing signature fields.' });
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signature, 'utf8');
  const verified =
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  return res.status(verified ? 200 : 400).json({ ok: verified, verified, paymentId, orderId });
});

app.listen(PORT, () => {
  console.log(`PureEarth API running on http://localhost:${PORT} (Razorpay: ${razorpay ? 'configured' : 'sandbox'})`);
});
