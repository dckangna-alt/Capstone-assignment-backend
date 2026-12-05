const router = require('express').Router();
const passport = require('passport');
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const ghOn = () => !!(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
const off = (req, res) => res.status(501).json({ success: false, message: 'GitHub sign-in is not set up on this server' });

router.post('/register', c.register);
router.post('/login', c.login);
router.get('/me', protect, c.me);
router.put('/me', protect, c.updateMe);
router.get('/github-enabled', (req, res) => res.json({ enabled: ghOn() })); // lets the login page hide the button
router.get('/github', (req, res, next) => ghOn() ? passport.authenticate('github', { session: false, scope: ['user:email'] })(req, res, next) : off(req, res));
router.get('/github/callback',
  (req, res, next) => ghOn() ? passport.authenticate('github', { session: false, failureRedirect: '/login.html?error=github' })(req, res, next) : off(req, res),
  c.githubDone);

module.exports = router;
