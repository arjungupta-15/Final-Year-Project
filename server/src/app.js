const express = require('express');
const cors = require('cors');
const { corsOrigin } = require('./config/env');
const ingestionRoutes = require('./routes/ingestionRoutes');
const ticketsCtrl = require('./controllers/ticketsController');

const app = express();
app.use(express.json());
app.use(cors({ origin: corsOrigin }));

// Health
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Feature routes
app.use('/api', ingestionRoutes);
app.get('/api/tickets', (req, res) => ticketsCtrl.getTickets(req, res));
app.post('/api/ingest/glpi', (req, res) => ticketsCtrl.ingestGlpi(req, res));

module.exports = app;
