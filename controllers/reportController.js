const Book = require('../models/bookModel');
const Transaction = require('../models/transactionModel');
const User = require('../models/userModel');

// @desc    Get stats for logged-in user
// @route   GET /api/reports/my-stats
// @access  Private
const getMyStats = async (req, res) => {
    try {
        const transactions = await Transaction.find({ member: req.user._id })
            .populate('book');

        const totalBorrowed = transactions.length;

        // Calculate Returns
        const currentLoans = transactions.filter(t => t.status === 'Issued').length;
        const returnedBooks = transactions.filter(t => t.status === 'Returned').length;

        // Calculate Favorite Genre
        const genreCounts = {};
        transactions.forEach(t => {
            const genre = t.book.genre;
            genreCounts[genre] = (genreCounts[genre] || 0) + 1;
        });

        let favoriteGenre = 'None';
        let maxCount = 0;
        for (const [genre, count] of Object.entries(genreCounts)) {
            if (count > maxCount) {
                maxCount = count;
                favoriteGenre = genre;
            }
        }

        // Calculate most frequently borrowed book
        const bookCounts = {};
        transactions.forEach(t => {
            const title = t.book.title;
            bookCounts[title] = (bookCounts[title] || 0) + 1;
        });

        let favoriteBook = 'None';
        let maxBookCount = 0;
        for (const [title, count] of Object.entries(bookCounts)) {
            if (count > maxBookCount) {
                maxBookCount = count;
                favoriteBook = title;
            }
        }

        res.json({
            totalBorrowed,
            currentLoans,
            returnedBooks,
            favoriteGenre,
            favoriteBook
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ... existing code ...
const getMostBorrowedBooks = async (req, res) => {
    try {
        const stats = await Transaction.aggregate([
            {
                $group: {
                    _id: '$book',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'books',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'bookDetails'
                }
            },
            {
                $unwind: '$bookDetails'
            }
        ]);
        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getOverdueBooks = async (req, res) => {
    try {
        const today = new Date();
        const overdue = await Transaction.find({
            status: 'Issued',
            dueDate: { $lt: today }
        })
            .populate('book', 'title ISBN')
            .populate('member', 'name email contact');

        res.json(overdue);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getInventoryStats = async (req, res) => {
    try {
        const totalBooks = await Book.countDocuments();
        const totalMembers = await User.countDocuments({ role: 'member' });
        const activeTransactions = await Transaction.countDocuments({ status: 'Issued' });

        const books = await Book.find();
        const totalCopies = books.reduce((acc, book) => acc + book.totalCopies, 0);
        const availableCopies = books.reduce((acc, book) => acc + book.copiesAvailable, 0);

        res.json({
            totalBookTitles: totalBooks,
            totalCopies,
            availableCopies,
            borrowedCopies: totalCopies - availableCopies,
            activeTransactions,
            totalMembers
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getMostBorrowedBooks,
    getOverdueBooks,
    getInventoryStats,
    getMyStats // Added export
};
