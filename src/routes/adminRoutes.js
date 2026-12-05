const router = require('express').Router();
const { stats } = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/stats', protect, restrictTo('admin'), stats);
module.exports = router;
