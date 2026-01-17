const Book = require('../models/bookModel');

// @desc    Get all books or search/filter
// @route   GET /api/books
// @access  Public
const getBooks = async (req, res) => {
    try {
        const { keyword, genre, availability } = req.query;
        let query = {};

        if (keyword) {
            query.$or = [
                { title: { $regex: keyword, $options: 'i' } },
                { author: { $regex: keyword, $options: 'i' } },
                { ISBN: { $regex: keyword, $options: 'i' } }
            ];
        }

        if (genre) {
            query.genre = genre;
        }

        if (availability === 'true') {
            query.copiesAvailable = { $gt: 0 };
        }

        const books = await Book.find(query);
        res.json(books);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get book by ID
// @route   GET /api/books/:id
// @access  Public
const getBookById = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);

        if (book) {
            res.json(book);
        } else {
            res.status(404).json({ message: 'Book not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add a book
// @route   POST /api/books
// @access  Private/Admin
const addBook = async (req, res) => {
    const { title, author, publication, ISBN, genre, publicationDate, totalCopies } = req.body;

    try {
        const bookExists = await Book.findOne({ ISBN });

        if (bookExists) {
            return res.status(400).json({ message: 'Book with this ISBN already exists' });
        }

        const book = await Book.create({
            title,
            author,
            publication,
            ISBN,
            genre,
            publicationDate,
            totalCopies,
            copiesAvailable: totalCopies // Initially all copies are available
        });

        res.status(201).json(book);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a book
// @route   PUT /api/books/:id
// @access  Private/Admin
const updateBook = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);

        if (book) {
            book.title = req.body.title || book.title;
            book.author = req.body.author || book.author;
            book.publication = req.body.publication || book.publication;
            book.ISBN = req.body.ISBN || book.ISBN;
            book.genre = req.body.genre || book.genre;
            book.publicationDate = req.body.publicationDate || book.publicationDate;

            if (req.body.totalCopies !== undefined) {
                // Adjust copiesAvailable based on the difference
                const diff = req.body.totalCopies - book.totalCopies;
                book.totalCopies = req.body.totalCopies;
                book.copiesAvailable += diff;
            }

            const updatedBook = await Book.save();
            res.json(updatedBook);
        } else {
            res.status(404).json({ message: 'Book not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a book
// @route   DELETE /api/books/:id
// @access  Private/Admin
const deleteBook = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);

        if (book) {
            await book.deleteOne();
            res.json({ message: 'Book removed' });
        } else {
            res.status(404).json({ message: 'Book not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all unique sections/genres
// @route   GET /api/sections
// @access  Public
const getSections = async (req, res) => {
    try {
        const sections = await Book.find().distinct('genre');
        res.json(sections);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getBooks,
    getBookById,
    addBook,
    updateBook,
    deleteBook,
    getSections
};
