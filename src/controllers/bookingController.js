const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const service = require('../services/bookingService');

const withDetails = (q) => q.populate({
  path: 'show', select: 'startsAt screen format language movie theatre',
  populate: [{ path: 'movie', select: 'title posterUrl genres languages certificate durationMins' }, { path: 'theatre', select: 'name area city' }],
});

exports.create = catchAsync(async (req, res) => res.status(201).json({ success: true, data: await service.createBooking(req.user, req.body) }));

exports.mine = catchAsync(async (req, res) => {
  const data = await withDetails(Booking.find({ user: req.user._id }).sort({ createdAt: -1 }));
  res.json({ success: true, count: data.length, data });
});

exports.all = catchAsync(async (req, res) => {
  const data = await withDetails(Booking.find().populate('user', 'name email').sort({ createdAt: -1 }));
  res.json({ success: true, count: data.length, data });
});

exports.getOne = catchAsync(async (req, res) => {
  const data = await withDetails(Booking.findById(req.params.id)).populate('user', 'name email');
  if (!data) throw new AppError(404, 'Booking not found');
  if (String(data.user._id) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError(403, 'This booking belongs to someone else');
  res.json({ success: true, data });
});

exports.cancel = catchAsync(async (req, res) => res.json({ success: true, data: await service.cancelBooking(req.user, req.params.id) }));
