const { Router } = require('express');
const ctrl = require('../controllers/ingestionController');
const ticketsCtrl = require('../controllers/ticketsController');
const store = require('../models/store');
const fs = require('fs');
const path = require('path');
const dataDir = path.resolve(__dirname, '../../data');
const kbFile = path.join(dataDir, 'kb.json');
function ensureKB() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(kbFile)) fs.writeFileSync(kbFile, JSON.stringify({ articles: [] }, null, 2));
}
function readKBLocal() {
  ensureKB();
  const raw = fs.readFileSync(kbFile, 'utf-8');
  try { const json = JSON.parse(raw || '{}'); return Array.isArray(json.articles) ? json.articles : []; } catch { return []; }
}
function writeKBLocal(articles) {
  ensureKB();
  fs.writeFileSync(kbFile, JSON.stringify({ articles }, null, 2));
}

const router = Router();

router.get('/connectors', ctrl.getConnectors);
router.get('/source-summary', ctrl.getSourceSummary);
router.get('/sync-logs', ctrl.getSyncLogs);
router.get('/alerts', ctrl.getAlerts);
router.post('/resync', ctrl.postResync);
router.post('/alerts/retry', ctrl.postAlertsRetry);

router.get('/tickets', (req, res) => {
  const all = store.readTickets();
  res.json(all);
});
router.post('/tickets', (req, res) => {
  const body = req.body || {};
  const title = body.title || 'New Ticket';
  const description = body.description || '';
  const priority = (body.priority || 'medium').toLowerCase();
  let category = (body.category || 'other').toLowerCase();
  if (category === 'others') category = 'other';
  const userId = body.userId || 'user-1';
  const userEmail = body.userEmail || '';
  const userPhone = body.userPhone || '';
  const now = new Date().toISOString();
  const text = `${title} ${description}`.toLowerCase();
  let assignedTeam = 'IT Support';
  if (text.includes('vpn')) assignedTeam = 'Network Team';
  else if (text.includes('network') || text.includes('wifi')) assignedTeam = 'Network Team';
  else if (text.includes('printer') || text.includes('hardware')) assignedTeam = 'Hardware Team';
  else if (text.includes('software') || text.includes('install')) assignedTeam = 'Software Team';
  const newTicket = {
    id: body.id || Date.now().toString(),
    title,
    description,
    category,
    priority,
    status: 'open',
    source: body.source || 'Manual',
    assignedTeam,
    aiRouted: true,
    aiClassified: true,
    createdAt: now,
    updatedAt: now,
    userId,
    userEmail,
    userPhone,
  };
  const list = store.readTickets();
  list.push(newTicket);
  store.writeTickets(list);
  res.status(201).json({ success: true, ticket: newTicket });
});

router.get('/kb', (req, res) => {
  const all = typeof store.readKB === 'function' ? store.readKB() : readKBLocal();
  res.json(all);
});

router.get('/kb/:id', (req, res) => {
  const id = req.params.id;
  const all = typeof store.readKB === 'function' ? store.readKB() : readKBLocal();
  const found = all.find(a => String(a.id) === String(id));
  if (!found) return res.status(404).json({ success: false, error: 'Not found' });
  res.json(found);
});

router.post('/kb', (req, res) => {
  const body = req.body || {};
  const id = body.id || `KB-${Date.now()}`;
  const title = body.title || '';
  const description = body.description || '';
  const category = (body.category || 'other').toLowerCase();
  const tags = Array.isArray(body.tags) ? body.tags : [];
  const steps = Array.isArray(body.steps) ? body.steps : [];
  const views = Number(body.views || 0);
  const trending = Boolean(body.trending || false);
  const now = new Date().toISOString();
  const article = { id, title, description, category, tags, steps, views, trending, createdAt: now, updatedAt: now };
  const list = typeof store.readKB === 'function' ? store.readKB() : readKBLocal();
  list.unshift(article);
  if (typeof store.writeKB === 'function') store.writeKB(list); else writeKBLocal(list);
  res.status(201).json({ success: true, article });
});
router.patch('/tickets/:id', (req, res) => {
  const id = req.params.id;
  const body = req.body || {};
  const allowed = ['status', 'assignedTeam', 'priority', 'title', 'description'];
  const patch = {};
  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, k)) patch[k] = body[k];
  }
  const list = store.readTickets();
  const idx = list.findIndex(t => String(t.id) === String(id));
  if (idx === -1) return res.status(404).json({ success: false, error: 'Ticket not found' });
  const prev = list[idx];
  const updated = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
  list[idx] = updated;
  store.writeTickets(list);
  try {
    if (prev.status !== 'resolved' && updated.status === 'resolved') {
      const to = updated.userEmail || process.env.NOTIFY_EMAIL || '';
      const apiKey = process.env.SENDGRID_API_KEY || '';
      const from = process.env.EMAIL_FROM || 'no-reply@helpdesk.local';
      if (to && apiKey) {
        const payload = {
          personalizations: [{ to: [{ email: to }] }],
          from: { email: from },
          subject: `Ticket ${updated.id} Resolved`,
          content: [{ type: 'text/plain', value: `Your ticket "${updated.title}" has been resolved by ${updated.assignedTeam || 'IT Support'}.` }],
        };
        const nodeFetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));
        const safeFetch = typeof fetch === 'function' ? fetch : nodeFetch;
        safeFetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }).catch(() => {});
      }
      const phoneTo = updated.userPhone || process.env.NOTIFY_PHONE || '';
      const twSid = process.env.TWILIO_ACCOUNT_SID || '';
      const twToken = process.env.TWILIO_AUTH_TOKEN || '';
      const twFrom = process.env.TWILIO_FROM_NUMBER || '';
      if (phoneTo && twSid && twToken && twFrom) {
        try {
          const twilio = require('twilio');
          const client = twilio(twSid, twToken);
          client.messages.create({ from: twFrom, to: phoneTo, body: `Ticket ${updated.id} Resolved: ${updated.title}` }).catch(() => {});
        } catch {}
      }
    }
  } catch {}
  res.json({ success: true, ticket: updated });
});
router.delete('/tickets/:id', (req, res) => {
  const id = req.params.id;
  const list = readTickets();
  const idx = list.findIndex(t => String(t.id) === String(id));
  if (idx === -1) return res.status(404).json({ success: false, error: 'Ticket not found' });
  list.splice(idx, 1);
  writeTickets(list);
  res.json({ success: true });
});

router.get('/debug/tickets-ctrl', (req, res) => {
  const t = ticketsCtrl || {};
  let resolved = null;
  try {
    resolved = require.resolve('../controllers/ticketsController');
  } catch {}
  res.json({ hasCreate: typeof t.createTicket, keys: Object.keys(t), resolved });
});

router.get('/debug/store', (req, res) => {
  try {
    const s = require('../models/store');
    let resolved = null;
    try { resolved = require.resolve('../models/store'); } catch {}
    const fs = require('fs');
    const text = fs.readFileSync(resolved, 'utf-8');
    res.json({ keys: Object.keys(s), resolved, len: text.length });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message || 'err') });
  }
});

module.exports = router;