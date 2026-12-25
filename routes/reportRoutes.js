const router = require('express').Router();
const reports = require('../controllers/reportController');
const { protect, admin } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/my-stats', reports.getMyStats);
router.get('/most-borrowed', admin, reports.getMostBorrowedBooks);
router.get('/overdue', admin, reports.getOverdueBooks);
router.get('/inventory', admin, reports.getInventoryStats);
router.get('/schema', admin, reports.getSchema);

module.exports = router;
