const router = require('express').Router();
const users = require('../controllers/userController');
const { protect, admin } = require('../middleware/authMiddleware');
const { parseId } = require('../middleware/errorMiddleware');

router.use(protect);
router.param('id', parseId);

router.get('/profile', users.getUserProfile);
router.get('/profile/books', users.getMyLoans);
router.get('/', admin, users.getUsers);
router.post('/', admin, users.addMember);
router.get('/:id', admin, users.getUserById);

module.exports = router;
