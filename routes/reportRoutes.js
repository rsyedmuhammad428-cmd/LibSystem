const express = require('express');
const router = express.Router();
const {
    getMostBorrowedBooks,
    getOverdueBooks,
    getInventoryStats,
    getMyStats
} = require('../controllers/reportController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/my-stats', protect, getMyStats);
router.get('/most-borrowed', protect, admin, getMostBorrowedBooks);
router.get('/overdue', protect, admin, getOverdueBooks);
router.get('/inventory', protect, admin, getInventoryStats);

module.exports = router;
