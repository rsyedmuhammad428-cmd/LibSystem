const Transaction = require('../models/transactionModel');
const Book = require('../models/bookModel');

// Helper to calculate fines (e.g., $1 per day overdue)
const calculateFine = (dueDate, returnDate) => {
    const due = new Date(dueDate);
    const returned = new Date(returnDate);
    const diffTime = returned - due;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays > 0 ? diffDays * 1 : 0; // $1 fine per day
};

// @desc    Borrow a book (Admin issues to a member)
// @route   POST /api/transactions/borrow
// @access  Private (Admin)
const borrowBook = async (req, res) => {
    const { bookId, dueDate, memberEmail } = req.body;

    try {
        const book = await Book.findById(bookId);

        if (!book) {
            return res.status(404).json({ message: 'Book not found' });
        }

        if (book.copiesAvailable <= 0) {
            return res.status(400).json({ message: 'Book not available' });
        }

        // Find member by email or Auto-Register
        const User = require('../models/userModel');
        let member = await User.findOne({ email: memberEmail });

        if (!member) {
            // Auto-register new member
            member = await User.create({
                name: memberEmail.split('@')[0], // Default name from email
                email: memberEmail,
                password: 'generated_password', // Placeholder, they won't login
                role: 'member'
            });
        }

        // Create transaction
        const transaction = await Transaction.create({
            book: bookId,
            member: member._id,
            dueDate: dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Default 7 days
        });

        // Update book availability
        book.copiesAvailable -= 1;
        await book.save();

        res.status(201).json(transaction);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Return a book
// @route   POST /api/transactions/return/:id
// @access  Private (Admin)
const returnBook = async (req, res) => {
    try {
        const transaction = await Transaction.findById(req.params.id);

        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        if (transaction.status === 'Returned') {
            return res.status(400).json({ message: 'Book already returned' });
        }

        transaction.returnDate = Date.now();
        transaction.status = 'Returned';
        transaction.fineAmount = calculateFine(transaction.dueDate, transaction.returnDate);

        await transaction.save();

        // Increment book copies
        const book = await Book.findById(transaction.book);
        if (book) {
            book.copiesAvailable += 1;
            await book.save();
        }

        res.json(transaction);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all transactions
// @route   GET /api/transactions
// @access  Private (Admin)
const getTransactions = async (req, res) => {
    try {
        const transactions = await Transaction.find()
            .populate('book', 'title author')
            .populate('member', 'name email');
        res.json(transactions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a transaction record
// @route   DELETE /api/transactions/:id
// @access  Private (Admin)
const deleteTransaction = async (req, res) => {
    try {
        const transaction = await Transaction.findById(req.params.id);

        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        // If deleting a transaction that is still "Issued", we might want to restore book inventory?
        // User asked to "remove detail", usually implies just cleaning the record. 
        // But for consistency: if book wasn't returned, we should probably add copy back or assume lost?
        // Let's just delete the record as requested. If they want to fix inventory, they can edit book.
        // Actually, if it's issued, we SHOULD increment copiesAvailable to avoid "ghost" borrowed books.
        if (transaction.status === 'Issued') {
            const book = await Book.findById(transaction.book);
            if (book) {
                book.copiesAvailable += 1;
                await book.save();
            }
        }

        await transaction.deleteOne();
        res.json({ message: 'Transaction removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    borrowBook,
    returnBook,
    getTransactions,
    deleteTransaction
};
