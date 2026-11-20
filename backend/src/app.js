// Builds and exports the Express app (no listen() here, so tests can import it).
// Each feature mounts its router below with one line. Keep the error
// handlers last.
const express = require('express');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// --- Feature routers -------------------------------------------------------
// Backend 1: app.use('/api/listings', require('./routes/listingRoutes'));
// Backend 2: app.use('/api/listings', require('./routes/listingManagementRoutes'));
// Backend 3: app.use('/api/auth', require('./routes/authRoutes'));
// ---------------------------------------------------------------------------

app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;
