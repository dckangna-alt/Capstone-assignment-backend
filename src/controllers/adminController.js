const Movie = require('../models/Movie');
const Theatre = require('../models/Theatre');
const Show = require('../models/Show');
const Booking = require('../models/Booking');
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');

exports.stats = catchAsync(async (req, res) => {
  const [movies, theatres, shows, users, agg] = await Promise.all([
    Movie.countDocuments(), Theatre.countDocuments(), Show.countDocuments({ startsAt: { $gte: new Date() } }), User.countDocuments(),
    Booking.aggregate([{ $match: { status: 'confirmed' } }, { $group: { _id: null, bookings: { $sum: 1 }, revenue: { $sum: '$total' }, tickets: { $sum: { $size: '$seats' } } } }]),
  ]);
  const a = agg[0] || { bookings: 0, revenue: 0, tickets: 0 };
  res.json({ success: true, data: { movies, theatres, upcomingShows: shows, users, bookings: a.bookings, tickets: a.tickets, revenue: a.revenue } });
});
