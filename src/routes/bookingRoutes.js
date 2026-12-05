const router = require('express').Router();
const c = require('../controllers/bookingController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);
router.post('/', c.create);
router.get('/mine', c.mine); // before '/:id'
router.get('/', restrictTo('admin'), c.all);
router.get('/:id', c.getOne);
router.patch('/:id/cancel', c.cancel);
module.exports = router;
