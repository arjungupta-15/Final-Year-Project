const { fetchGlpiTickets } = require('./services/glpiTickets');
const { fetchMysqlTickets } = require('./services/mysqlTickets');
const { mergeTickets } = require('./models/store');

function startScheduler() {
  const enabled = (process.env.GLPI_POLL_ENABLED || 'true').toLowerCase() === 'true';
  const intervalMs = Number(process.env.GLPI_POLL_INTERVAL_MS || 60000);
  if (!enabled) return;

  const run = async () => {
    try {
      const list = await fetchGlpiTickets(200);
      if (Array.isArray(list) && list.length) {
        mergeTickets(list, 'GLPI');
        return;
      }
    } catch {}
    try {
      const dbList = await fetchMysqlTickets(200);
      if (Array.isArray(dbList) && dbList.length) mergeTickets(dbList, 'GLPI');
    } catch {}
  };

  run();
  setInterval(run, intervalMs);
}

module.exports = { startScheduler };
