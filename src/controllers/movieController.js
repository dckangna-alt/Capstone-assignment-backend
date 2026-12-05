const Movie = require('../models/Movie');
const Show = require('../models/Show');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const FIELDS = ['title', 'description', 'genres', 'languages', 'durationMins', 'certificate', 'rating', 'votes', 'releaseDate', 'cast', 'director', 'posterUrl', 'status', 'featured'];
const clean = (b) => {
  const out = Object.fromEntries(FIELDS.filter((f) => b[f] !== undefined).map((f) => [f, b[f]]));
  ['genres', 'languages', 'cast'].forEach((k) => { // accept "a, b" or ["a","b"]
    if (out[k] !== undefined) out[k] = (Array.isArray(out[k]) ? out[k] : String(out[k]).split(',')).map((x) => String(x).trim()).filter(Boolean);
  });
  if (out.genres) out.genres = out.genres.map((g) => g.toLowerCase());
  return out;
};

// GET /api/movies?status=&genre=&language=&q=&featured=true
exports.list = catchAsync(async (req, res) => {
  const { status, genre, language, q, featured } = req.query;
  const f = {};
  if (status) f.status = status;
  if (genre) f.genres = String(genre).toLowerCase();
  if (language) f.languages = new RegExp(`^${String(language).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (q) f.title = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (featured === 'true') f.featured = true;
  const data = await Movie.find(f).sort(status === 'coming_soon' ? { releaseDate: 1 } : { rating: -1 });
  res.json({ success: true, count: data.length, data });
});

exports.getOne = catchAsync(async (req, res) => {
  const data = await Movie.findById(req.params.id);
  if (!data) throw new AppError(404, 'Movie not found');
  res.json({ success: true, data });
});

exports.create = catchAsync(async (req, res) => res.status(201).json({ success: true, data: await Movie.create(clean(req.body)) }));

exports.update = catchAsync(async (req, res) => {
  const movie = await Movie.findById(req.params.id);
  if (!movie) throw new AppError(404, 'Movie not found');
  movie.set(clean(req.body));
  await movie.save();
  res.json({ success: true, data: movie });
});

exports.remove = catchAsync(async (req, res) => {
  const movie = await Movie.findById(req.params.id);
  if (!movie) throw new AppError(404, 'Movie not found');
  const showIds = (await Show.find({ movie: movie._id }, '_id')).map((s) => s._id);
  await Booking.updateMany({ show: { $in: showIds }, status: 'confirmed' }, { status: 'cancelled' });
  await Show.deleteMany({ movie: movie._id });
  await movie.deleteOne();
  res.json({ success: true, message: 'Movie, its shows and their bookings were removed' });
});
