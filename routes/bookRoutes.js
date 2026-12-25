const router = require('express').Router();
const books = require('../controllers/bookController');
const { protect, admin } = require('../middleware/authMiddleware');
const { parseId } = require('../middleware/errorMiddleware');

router.param('id', parseId);

router.get('/', books.getBooks);
router.get('/categories', books.getCategories); // before /:id
router.get('/:id', books.getBookById);
router.post('/', protect, admin, books.addBook);
router.put('/:id', protect, admin, books.updateBook);
router.delete('/:id', protect, admin, books.deleteBook);

module.exports = router;
