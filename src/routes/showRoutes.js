const router = require('express').Router();
const c = require('../controllers/showController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/', c.list);
router.get('/:id', c.getOne);
router.post('/', protect, restrictTo('admin'), c.create);
router.delete('/:id', protect, restrictTo('admin'), c.remove);
module.exports = router;
