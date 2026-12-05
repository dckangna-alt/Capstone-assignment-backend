const Show = require('../models/Show');
const Theatre = require('../models/Theatre');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const FIELDS = ['movie', 'theatre', 'screen', 'format', 'language', 'startsAt', 'seatsPerRow', 'tiers'];

// GET /api/shows?movie=<id>&city=Delhi&from=<ISO>&to=<ISO>
// The browser sends the start/end of the chosen day in ITS timezone, so dates are never off by hours.
exports.list = catchAsync(async (req, res) => {
  const { movie, city, theatre, from, to } = req.query;
  const f = {};
  if (movie) f.movie = movie;
  if (theatre) f.theatre = theatre;
  if (city) f.theatre = { $in: await Theatre.find({ city }).distinct('_id') };
  const start = from ? new Date(from) : new Date();
  f.startsAt = { $gte: start > new Date() ? start : new Date() }; // never list shows already started
  if (to) f.startsAt.$lte = new Date(to);
  const data = await Show.find(f)
    .populate('theatre', 'name area city amenities')
    .populate('movie', 'title languages')
    .sort({ startsAt: 1 });
  res.json({ success: true, count: data.length, data });
});

exports.getOne = catchAsync(async (req, res) => {
  const data = await Show.findById(req.params.id).populate('movie').populate('theatre');
  if (!data) throw new AppError(404, 'Show not found');
  res.json({ success: true, data });
});

exports.create = catchAsync(async (req, res) => {
  const body = Object.fromEntries(FIELDS.filter((k) => req.body[k] !== undefined).map((k) => [k, req.body[k]]));
  res.status(201).json({ success: true, data: await Show.create(body) });
});

exports.remove = catchAsync(async (req, res) => {
  const show = await Show.findById(req.params.id);
  if (!show) throw new AppError(404, 'Show not found');
  await Booking.updateMany({ show: show._id, status: 'confirmed' }, { status: 'cancelled' });
  await show.deleteOne();
  res.json({ success: true, message: 'Show removed and bookings cancelled' });
});
