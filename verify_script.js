const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

const runVerification = async () => {
    try {
        console.log('--- Starting Verification ---');

        // 1. Register Admin
        console.log('\n[1] Registering Admin...');
        let adminToken;
        try {
            const res = await axios.post(`${API_URL}/auth/register`, {
                name: 'Admin User',
                email: 'admin@example.com',
                password: 'password123',
                role: 'admin',
                contact: '1234567890'
            });
            adminToken = res.data.token;
            console.log('Admin Registered/Logged In. Token received.');
        } catch (err) {
            if (err.response && err.response.data.message === 'User already exists') {
                console.log('Admin already exists. Logging in...');
                const res = await axios.post(`${API_URL}/auth/login`, {
                    email: 'admin@example.com',
                    password: 'password123'
                });
                adminToken = res.data.token;
                console.log('Admin Logged In.');
            } else {
                console.error('Register Admin Failed:', err.response ? err.response.data : err.message);
                return;
            }
        }

        // 2. Register Member
        console.log('\n[2] Registering Member...');
        let memberToken;
        let memberId;
        try {
            const res = await axios.post(`${API_URL}/auth/register`, {
                name: 'John Doe',
                email: 'john@example.com',
                password: 'password123',
                contact: '0987654321'
            });
            memberToken = res.data.token;
            memberId = res.data._id;
            console.log('Member Registered. Token received.');
        } catch (err) {
            if (err.response && err.response.data.message === 'User already exists') {
                console.log('Member already exists. Logging in...');
                const res = await axios.post(`${API_URL}/auth/login`, {
                    email: 'john@example.com',
                    password: 'password123'
                });
                memberToken = res.data.token;
                memberId = res.data._id;
                console.log('Member Logged In.');
            } else {
                console.error('Register Member Failed:', err.response ? err.response.data : err.message);
                return;
            }
        }

        const adminConfig = {
            headers: { Authorization: `Bearer ${adminToken}` }
        };
        const memberConfig = {
            headers: { Authorization: `Bearer ${memberToken}` }
        };

        // 3. Add Book (Admin)
        console.log('\n[3] Adding Book...');
        let bookId;
        const isbn = '978-3-16-148410-' + Math.floor(Math.random() * 1000); // Random ISBN to avoid unique error on re-runs
        try {
            const res = await axios.post(`${API_URL}/books`, {
                title: 'Concepts of AI',
                author: 'Alan Turing',
                publication: 'Oxford Press',
                ISBN: isbn,
                genre: 'AI',
                publicationDate: '2023-01-01',
                totalCopies: 5
            }, adminConfig);
            bookId = res.data._id;
            console.log('Book Added:', res.data.title);
        } catch (err) {
            console.error('Add Book Failed:', err.response ? err.response.data : err.message);
        }

        // 4. Get Books (Public)
        console.log('\n[4] Searching Books...');
        try {
            const res = await axios.get(`${API_URL}/books?keyword=AI`);
            console.log(`Found ${res.data.length} books matching 'AI'`);
        } catch (err) {
            console.error('Search Books Failed:', err.message);
        }

        // 5. Borrow Book (Admin issues to Member)
        console.log('\n[5] Issuing Book (Admin)...');
        let transactionId;
        try {
            const res = await axios.post(`${API_URL}/transactions/borrow`, {
                bookId: bookId,
                memberEmail: 'john@example.com', // Using member email as per new flow
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            }, adminConfig); // Using adminConfig
            transactionId = res.data._id;
            console.log('Book Issued. Transaction ID:', transactionId);
        } catch (err) {
            console.error('Issue Book Failed:', err.response ? err.response.data : err.message);
        }

        // 6. Check Inventory (Admin) - Should be 4 available
        console.log('\n[6] Checking Inventory Stats...');
        try {
            const res = await axios.get(`${API_URL}/reports/inventory`, adminConfig);
            console.log('Inventory Stats:', res.data);
        } catch (err) {
            console.error('Check Inventory Failed:', err.message);
        }

        // 7. Return Book (Admin)
        console.log('\n[7] Returning Book...');
        try {
            const res = await axios.post(`${API_URL}/transactions/return/${transactionId}`, {}, adminConfig);
            console.log('Book Returned. Status:', res.data.status);
        } catch (err) {
            console.error('Return Book Failed:', err.response ? err.response.data : err.message);
        }

        // 8. Check Reports (Admin)
        console.log('\n[8] Checking Reports...');
        try {
            const res = await axios.get(`${API_URL}/reports/most-borrowed`, adminConfig);
            console.log('Most Borrowed Books:', res.data.length);
        } catch (err) {
            console.error('Reports Failed:', err.message);
        }

        console.log('\n--- Verification Complete ---');

    } catch (error) {
        console.error('Verification Error:', error.message);
    }
};

runVerification();
