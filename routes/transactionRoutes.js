const router = require('express').Router();
const loans = require('../controllers/transactionController');
const { protect, admin } = require('../middleware/authMiddleware');
const { parseId } = require('../middleware/errorMiddleware');

router.use(protect, admin);
router.param('id', parseId);

router.get('/', loans.getLoans);
router.post('/borrow', loans.borrowBook);
router.post('/return/:id', loans.returnBook);
router.post('/pay/:id', loans.payFine);
router.delete('/:id', loans.deleteLoan);

module.exports = router;
