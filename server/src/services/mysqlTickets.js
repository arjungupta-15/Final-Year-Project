const mysql = require('mysql2/promise');
const { mysql: cfg } = require('../config/env');

function mapStatus(n) {
  const v = Number(n || 0);
  if (v === 1) return 'open';
  if (v === 2) return 'in_progress';
  if (v === 4) return 'resolved';
  if (v === 6) return 'closed';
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

async function fetchMysqlTickets(limit = 200) {
  const conn = await mysql.createConnection({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.pass, database: cfg.db });
  const [rows] = await conn.execute(
    'SELECT id, name, content, status, date, date_mod, users_id_recipient FROM glpi_tickets ORDER BY id DESC LIMIT ?',
    [limit],
  );
  await conn.end();
  return rows.map(r => {
    const desc = r.content || r.name || '';
    const cls = classify(desc);
    return {
      id: String(r.id),
      title: r.name || `GLPI Ticket #${r.id}`,
      description: desc,
      category: cls.category,
      priority: cls.priority,
      status: mapStatus(r.status),
      source: 'GLPI',
      assignedTeam: cls.team,
      aiRouted: true,
      aiClassified: true,
      createdAt: r.date || new Date().toISOString(),
      updatedAt: r.date_mod || r.date || new Date().toISOString(),
      userId: String(r.users_id_recipient || 'glpi-user'),
    };
  });
}

module.exports = { fetchMysqlTickets };
