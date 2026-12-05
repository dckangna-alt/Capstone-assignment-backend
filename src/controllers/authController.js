const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const session = (res, code, user) => res.status(code).json({ success: true, token: user.token(), user: user.toPublic() });

exports.register = catchAsync(async (req, res) => {
  const { name, email, password, city } = req.body;
  if (!password) throw new AppError(400, 'Please choose a password');
  session(res, 201, await User.create({ name, email, password, city })); // role is always 'user'
});

exports.login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError(400, 'Enter your email and password');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.checkPassword(password))) throw new AppError(401, 'Wrong email or password');
  session(res, 200, user);
});

exports.me = (req, res) => res.json({ success: true, user: req.user.toPublic() });

exports.updateMe = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  const { name, city, password } = req.body;
  if (name) user.name = name;
  if (city) user.city = city;
  if (password) user.password = password;
  await user.save();
  res.json({ success: true, user: user.toPublic() });
});

// GitHub OAuth finished: send the JWT to the browser in the URL #hash
exports.githubDone = (req, res) => res.redirect(`/auth-done.html#token=${req.user.token()}`);
