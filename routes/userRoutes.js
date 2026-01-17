const express = require('express');
const router = express.Router();
const {
    getUserProfile,
    getUsers,
    getUserById,
    getMyBorrowedBooks
} = require('../controllers/userController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, admin, getUsers);

router.get('/profile', protect, getUserProfile);
router.get('/profile/books', protect, getMyBorrowedBooks);

router.get('/:id', protect, admin, getUserById);

module.exports = router;
