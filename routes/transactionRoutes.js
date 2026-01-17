const express = require('express');
const router = express.Router();
const {
    borrowBook,
    returnBook,
    getTransactions,
    deleteTransaction
} = require('../controllers/transactionController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, getTransactions);

router.post('/borrow', protect, admin, borrowBook); // Admin only
router.post('/return/:id', protect, admin, returnBook); // Admin only
router.delete('/:id', protect, admin, deleteTransaction); // Admin only

module.exports = router;
