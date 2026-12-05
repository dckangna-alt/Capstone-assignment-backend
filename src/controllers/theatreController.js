const Theatre = require('../models/Theatre');
const Show = require('../models/Show');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

exports.list = catchAsync(async (req, res) => {
  const f = req.query.city ? { city: req.query.city } : {};
  res.json({ success: true, data: await Theatre.find(f).sort({ city: 1, name: 1 }) });
});

exports.create = catchAsync(async (req, res) => {
  const { name, city, area, amenities } = req.body;
  const list = (Array.isArray(amenities) ? amenities : String(amenities || '').split(',')).map((a) => a.trim()).filter(Boolean);
  res.status(201).json({ success: true, data: await Theatre.create({ name, city, area, amenities: list }) });
});

exports.remove = catchAsync(async (req, res) => {
  const t = await Theatre.findById(req.params.id);
  if (!t) throw new AppError(404, 'Theatre not found');
  const showIds = (await Show.find({ theatre: t._id }, '_id')).map((s) => s._id);
  await Booking.updateMany({ show: { $in: showIds }, status: 'confirmed' }, { status: 'cancelled' });
  await Show.deleteMany({ theatre: t._id });
  await t.deleteOne();
  res.json({ success: true, message: 'Theatre and its shows removed' });
});
