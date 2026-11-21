const config = require('./config/env');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const pool = require('./config/database');
const { requireAuth } = require('./middleware/auth');

const app = express();

app.use(helmet());
// Mobile apps don't send an Origin header, so CORS only matters for the web build.
app.use(cors(config.corsOrigins.length ? { origin: config.corsOrigins } : {}));
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => {
  req.body ??= {}; // Express 5 leaves req.body undefined when there is no body
  next();
});

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
const aiLimiter = rateLimit({ windowMs: 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

app.get('/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});

// Public routes
app.use('/api/auth', authLimiter, require('./routes/auth'));

// Everything below needs a valid token
app.use('/api', requireAuth);
app.use('/api/children/:childId/insights', aiLimiter);
app.use('/api/children/:childId/chat', aiLimiter);
app.use('/api/users', require('./routes/users'));
app.use('/api/children', require('./routes/children'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/therapists', require('./routes/therapists').router);
app.use('/api/appointments', require('./routes/appointments'));

app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// Errors: show the message only when it was written for the client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request body too large' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: err.expose ? err.message : 'Something went wrong' });
});

if (require.main === module) {
  app.listen(config.port, () => console.log(`Autimate API listening on port ${config.port}`));
}

module.exports = app;
