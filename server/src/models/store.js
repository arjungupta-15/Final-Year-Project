const fs = require('fs');
const path = require('path');

const dataDir = path.resolve(__dirname, '../../data');
const ticketsFile = path.join(dataDir, 'tickets.json');

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(ticketsFile)) fs.writeFileSync(ticketsFile, JSON.stringify({ tickets: [] }, null, 2));
}

function readTickets() {
  ensureDataDir();
  try {
    const raw = fs.readFileSync(ticketsFile, 'utf-8');
    const json = JSON.parse(raw || '{}');
    return Array.isArray(json.tickets) ? json.tickets : [];
  } catch {
    return [];
  }
}

function writeTickets(tickets) {
  ensureDataDir();
  const payload = { tickets };
  fs.writeFileSync(ticketsFile, JSON.stringify(payload, null, 2));
}

function mergeTickets(newTickets, source) {
  const existing = readTickets();
  const byId = new Map(existing.map(t => [t.id, t]));
  newTickets.forEach(nt => {
    const id = nt.id?.toString();
    if (!id) return;
    const prev = byId.get(id);
    const merged = { ...(prev || {}), ...nt, source: source || nt.source || 'Manual' };
    byId.set(id, merged);
  });
  const mergedList = Array.from(byId.values()).sort((a, b) => {
    const bt = new Date(b.updatedAt || b.createdAt || 0).getTime();
    const at = new Date(a.updatedAt || a.createdAt || 0).getTime();
    return bt - at;
  });
  writeTickets(mergedList);
  return mergedList;
}

module.exports = { readTickets, writeTickets, mergeTickets };
