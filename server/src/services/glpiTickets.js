const { glpi } = require('../config/env');

const nodeFetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));
const safeFetch = typeof fetch === 'function' ? fetch : nodeFetch;

async function initSession() {
  if (!glpi.baseUrl || !glpi.appToken || !glpi.userToken) return null;
  const res = await safeFetch(`${glpi.baseUrl}/initSession`, {
    method: 'POST',
    headers: { 'App-Token': glpi.appToken, 'Authorization': `user_token ${glpi.userToken}` },
  });
  const json = await res.json();
  return json?.session_token || null;
}

function mapStatus(s) {
  const n = Number(s || 0);
  if (n === 1) return 'open';
  if (n === 2) return 'in_progress';
  if (n === 4) return 'resolved';
  if (n === 6) return 'closed';
  return 'open';
}

function classify(text) {
  const t = (text || '').toLowerCase();
  if (t.includes('password') || t.includes('login') || t.includes('account')) return { category: 'password', priority: 'high', team: 'IT Support' };
  if (t.includes('vpn') || t.includes('remote')) return { category: 'vpn', priority: 'high', team: 'Network Team' };
  if (t.includes('network') || t.includes('internet') || t.includes('wifi')) return { category: 'network', priority: t.includes('down') || t.includes('not working') ? 'critical' : 'high', team: 'Network Team' };
  if (t.includes('software') || t.includes('install') || t.includes('application')) return { category: 'software', priority: 'low', team: 'Software Team' };
  if (t.includes('printer') || t.includes('hardware') || t.includes('keyboard') || t.includes('mouse')) return { category: 'hardware', priority: 'medium', team: 'Hardware Team' };
  return { category: 'other', priority: 'medium', team: 'IT Support' };
}

async function fetchGlpiTickets(limit = 100) {
  const token = await initSession();
  if (!token) return [];
  const headers = { 'App-Token': glpi.appToken, 'Session-Token': token };
  const res = await safeFetch(`${glpi.baseUrl}/Ticket?range=0-${Math.max(0, limit - 1)}`, { headers });
  const rows = await res.json();
  const list = Array.isArray(rows) ? rows : [];
  return list.map(r => {
    const desc = r.content || r.name || '';
    const cls = classify(desc);
    return {
      id: String(r.id ?? r.ID ?? r.ticket_id ?? Math.random().toString(36).slice(2)),
      title: r.name || `GLPI Ticket #${r.id}`,
      description: desc,
      category: cls.category,
      priority: cls.priority,
      status: mapStatus(r.status),
      source: 'GLPI',
      assignedTeam: cls.team,
      aiRouted: true,
      aiClassified: true,
      createdAt: r.date || r.date_creation || new Date().toISOString(),
      updatedAt: r.date_mod || r.date || new Date().toISOString(),
      userId: String(r.users_id_recipient || r.users_id_requester || 'glpi-user'),
    };
  });
}

module.exports = { fetchGlpiTickets };