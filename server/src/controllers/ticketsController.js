const { readTickets, mergeTickets } = require('../models/store');
const { fetchGlpiTickets } = require('../services/glpiTickets');
const { fetchMysqlTickets } = require('../services/mysqlTickets');

async function getTickets(req, res) {
  const all = readTickets();
  res.json(all);
}

async function ingestGlpi(req, res) {
  try {
    const list = await fetchGlpiTickets(200);
    let merged = [];
    if (Array.isArray(list) && list.length) {
      merged = mergeTickets(list, 'GLPI');
    } else {
      const dbList = await fetchMysqlTickets(200);
      merged = mergeTickets(dbList, 'GLPI');
    }
    res.json({ success: true, count: list.length, total: merged.length });
  } catch (e) {
    res.status(500).json({ success: false, error: 'GLPI ingest failed' });
  }
}

module.exports = { getTickets, ingestGlpi };
