// Builds and exports the Express app (no listen() here, so tests can import it).
// Each feature mounts its router below with one line. Keep the error
// handlers last.
const express = require('express');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { UPLOAD_DIR, URL_PREFIX } = require('./utils/photoStorage');

const app = express();

app.use(express.json({ limit: '100kb' }));

// Uploaded listing photos (Backend 2). nosniff stops browsers from treating a
// file as anything other than the image type its extension says.
app.use(
  URL_PREFIX,
  express.static(UPLOAD_DIR, {
    index: false,
    setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
  }),
);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// --- Feature routers -------------------------------------------------------
app.use('/api/listings', require('./routes/listingRoutes')); // Backend 1
app.use('/api/listings', require('./routes/listingManagementRoutes')); // Backend 2
app.use('/api/auth', require('./routes/authRoutes')); // Backend 3
app.use('/api/users', require('./routes/userRoutes')); // Backend 3
app.use('/api/listings', require('./routes/messageRoutes').listingMessages); // Backend 3
app.use('/api/messages', require('./routes/messageRoutes').inbox); // Backend 3
// ---------------------------------------------------------------------------

app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;
