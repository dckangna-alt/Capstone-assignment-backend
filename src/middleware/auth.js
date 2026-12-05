const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// Authentication: valid JWT -> req.user
exports.protect = catchAsync(async (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) throw new AppError(401, 'Please sign in to continue');
  let decoded;
  try { decoded = jwt.verify(h.slice(7), process.env.JWT_SECRET); }
  catch { throw new AppError(401, 'Your session expired. Please sign in again'); }
  const user = await User.findById(decoded.id);
  if (!user) throw new AppError(401, 'Account not found');
  req.user = user;
  next();
});

// Authorization (RBAC)
exports.restrictTo = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new AppError(403, 'You are not allowed to do this'));
