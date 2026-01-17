const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/userModel');
const Book = require('./models/bookModel');
const Transaction = require('./models/transactionModel');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const importData = async () => {
    try {
        await Transaction.deleteMany();
        await Book.deleteMany();
        await User.deleteMany();

        // Create Users
        const createdUsers = await User.create([
            {
                name: 'Admin User',
                email: 'admin@example.com',
                password: 'password123',
                role: 'admin'
            },
            {
                name: 'Student One',
                email: 'student@example.com',
                password: 'password123',
                role: 'member'
            }
        ]);

        // Create Books
        const books = [
            {
                title: 'Introduction to Algorithms',
                author: 'Thomas H. Cormen',
                publication: 'MIT Press',
                ISBN: '9780262033848',
                genre: 'Computer Science',
                publicationDate: '2009-07-31',
                totalCopies: 5,
                copiesAvailable: 5
            },
            {
                title: 'Clean Code',
                author: 'Robert C. Martin',
                publication: 'Prentice Hall',
                ISBN: '9780132350884',
                genre: 'Software Engineering',
                publicationDate: '2008-08-01',
                totalCopies: 3,
                copiesAvailable: 3
            },
            {
                title: 'A Brief History of Time',
                author: 'Stephen Hawking',
                publication: 'Bantam Books',
                ISBN: '9780553380163',
                genre: 'Physics',
                publicationDate: '1998-09-01',
                totalCopies: 4,
                copiesAvailable: 4
            },
            {
                title: 'The Feynman Lectures on Physics',
                author: 'Richard Feynman',
                publication: 'Basic Books',
                ISBN: '9780465021828',
                genre: 'Physics',
                publicationDate: '2010-01-01',
                totalCopies: 2,
                copiesAvailable: 2
            },
            {
                title: 'Calculus',
                author: 'James Stewart',
                publication: 'Cengage Learning',
                ISBN: '9781285740621',
                genre: 'Mathematics',
                publicationDate: '2015-01-01',
                totalCopies: 6,
                copiesAvailable: 6
            },
            {
                title: 'Linear Algebra Done Right',
                author: 'Sheldon Axler',
                publication: 'Springer',
                ISBN: '9783319110790',
                genre: 'Mathematics',
                publicationDate: '2014-11-06',
                totalCopies: 4,
                copiesAvailable: 4
            },
            {
                title: 'Artificial Intelligence: A Modern Approach',
                author: 'Stuart Russell',
                publication: 'Pearson',
                ISBN: '9780134610993',
                genre: 'AI',
                publicationDate: '2020-04-28',
                totalCopies: 5,
                copiesAvailable: 5
            },
            {
                title: 'Deep Learning',
                author: 'Ian Goodfellow',
                publication: 'MIT Press',
                ISBN: '9780262035613',
                genre: 'AI',
                publicationDate: '2016-11-18',
                totalCopies: 3,
                copiesAvailable: 3
            }
        ];

        await Book.insertMany(books);

        console.log('Data Imported!');
        process.exit();
    } catch (error) {
        console.error(`${error}`);
        process.exit(1);
    }
};

importData();
