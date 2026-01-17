const express = require('express');
const router = express.Router();
const {
    getBooks,
    getBookById,
    addBook,
    updateBook,
    deleteBook,
    getSections
} = require('../controllers/bookController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/')
    .get(getBooks)
    .post(protect, admin, addBook);

router.get('/sections', getSections); // Needs to be before /:id to not be caught as id

router.route('/:id')
    .get(getBookById)
    .put(protect, admin, updateBook)
    .delete(protect, admin, deleteBook);

module.exports = router;
