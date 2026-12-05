const express = require('express');
const path = require('path');
const passport = require('passport');
require('./config/passport');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
app.use(express.json());
app.use(passport.initialize());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'cinebuzz' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/movies', require('./routes/movieRoutes'));
app.use('/api/theatres', require('./routes/theatreRoutes'));
app.use('/api/shows', require('./routes/showRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;
