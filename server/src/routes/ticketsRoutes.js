const { Router } = require('express');
const ctrl = require('../controllers/ticketsController');

const router = Router();

router.get('/tickets', ctrl.getTickets);
router.post('/ingest/glpi', ctrl.ingestGlpi);
router.post('/ingest/glpi-db', ctrl.ingestGlpiDb);

module.exports = router;
