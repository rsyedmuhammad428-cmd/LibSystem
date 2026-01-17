const API_URL = '/api'; // Use relative path for production compatibility

// State
let currentUser = JSON.parse(localStorage.getItem('user'));
let token = localStorage.getItem('token');

// DOM Elements
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const userGreeting = document.getElementById('user-greeting');
const navLinks = document.getElementById('nav-links');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const booksGrid = document.getElementById('books-grid');
const searchInput = document.getElementById('search-input');
const genresFilter = document.getElementById('genre-filter');
const adminControls = document.getElementById('admin-controls');
const addBookModal = document.getElementById('add-book-modal');
const addBookForm = document.getElementById('add-book-form');

// Auth Functions
function showAuthTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`button[onclick="showAuthTab('${tab}')"]`).classList.add('active');

    if (tab === 'login') {
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
    } else {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
    }
}

// Automatically show login form directly (No tabs)
document.addEventListener('DOMContentLoaded', () => {
    if (currentUser && token) {
        showDashboard();
    } else {
        showAuthTab('login');
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (res.ok) {
            login(data);
        } else {
            alert(data.message);
        }
    } catch (err) {
        console.error(err);
        alert('Login failed');
    }
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const contact = document.getElementById('reg-contact').value;
    const role = 'admin'; // Enforce Admin role for public registration

    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, contact, role })
        });
        const data = await res.json();

        if (res.ok) {
            login(data);
        } else {
            alert(data.message);
        }
    } catch (err) {
        console.error(err);
        alert('Registration failed');
    }
});

function login(userData) {
    currentUser = userData;
    token = userData.token;
    localStorage.setItem('user', JSON.stringify(currentUser));
    localStorage.setItem('token', token);
    showDashboard();
}

function logout() {
    currentUser = null;
    token = null;
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    authSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
    navLinks.classList.add('hidden');
}

// Dashboard Functions
async function showDashboard() {
    authSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    navLinks.classList.remove('hidden');
    userGreeting.textContent = `Hi, ${currentUser.name} (${currentUser.role})`;

    if (currentUser.role === 'admin') {
        adminControls.classList.remove('hidden');
        document.getElementById('nav-all-records').classList.remove('hidden');
        document.getElementById('admin-stats-container').classList.remove('hidden');
        fetchAdminStats();
    } else {
        adminControls.classList.add('hidden');
        document.getElementById('nav-all-records').classList.add('hidden');
        document.getElementById('admin-stats-container').classList.add('hidden');
    }

    await fetchGenres();
    await fetchBooks();
}

async function fetchAdminStats() {
    try {
        const res = await fetch(`${API_URL}/reports/inventory`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const stats = await res.json();

        document.getElementById('stat-unique-titles').textContent = stats.totalBookTitles;
        document.getElementById('stat-total-copies').textContent = stats.totalCopies;
        document.getElementById('stat-borrowed-copies').textContent = stats.borrowedCopies;
    } catch (err) {
        console.error('Error fetching admin stats:', err);
    }
}

async function fetchGenres() {
    const res = await fetch(`${API_URL}/books/sections`);
    const genres = await res.json();
    genresFilter.innerHTML = '<option value="">All Genres</option>' +
        genres.map(g => `<option value="${g}">${g}</option>`).join('');
}

async function fetchBooks() {
    const keyword = searchInput.value;
    const genre = genresFilter.value;
    let url = `${API_URL}/books?`;
    if (keyword) url += `keyword=${keyword}&`;
    if (genre) url += `genre=${genre}`;

    const res = await fetch(url);
    const books = await res.json();
    renderBooks(books);
}

function renderBooks(books) {
    booksGrid.innerHTML = books.map(book => `
        <div class="book-card">
            <h3>${book.title}</h3>
            <div class="book-info">Author: ${book.author}</div>
            <div class="book-info">Genre: ${book.genre}</div>
            <div class="book-info">ISBN: ${book.ISBN}</div>
            <div class="status ${book.copiesAvailable > 0 ? 'available' : 'unavailable'}">
                ${book.copiesAvailable} / ${book.totalCopies} Available
            </div>
            ${currentUser.role === 'admin' && book.copiesAvailable > 0
            ? `<button style="margin-top: 10px; width: 100%;" onclick="openIssueModal('${book._id}', '${book.title}')">Issue Book</button>`
            : ''}
            ${currentUser.role === 'admin'
            ? `<button style="margin-top: 10px; width: 100%; background-color: var(--danger)" onclick="deleteBook('${book._id}')">Delete Book</button>`
            : ''}
        </div>
    `).join('');
}

async function deleteBook(id) {
    if (!confirm('Are you sure you want to remove this book from the library?')) return;

    try {
        const res = await fetch(`${API_URL}/books/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (res.ok) {
            alert('Book removed successfully');
            fetchBooks();
        } else {
            const data = await res.json();
            alert(data.message);
        }
    } catch (err) {
        alert('Error deleting book');
    }
}

async function borrowBook(bookId) {
    if (!confirm('Confirm borrow this book?')) return;

    try {
        const res = await fetch(`${API_URL}/transactions/borrow`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ bookId })
        });

        if (res.ok) {
            alert('Book borrowed successfully!');
            fetchBooks(); // Refresh list
        } else {
            const data = await res.json();
            alert(data.message);
        }
    } catch (err) {
        alert('Error borrowing book');
    }
}

const addMemberModal = document.getElementById('add-member-modal');
const addMemberForm = document.getElementById('add-member-form');
const issueBookModal = document.getElementById('issue-book-modal');
const issueBookForm = document.getElementById('issue-book-form');

// Admin Functions
function toggleAddBookModal() {
    addBookModal.classList.toggle('hidden');
}

function toggleAddMemberModal() {
    addMemberModal.classList.toggle('hidden');
}

function toggleIssueBookModal() {
    issueBookModal.classList.toggle('hidden');
}

function openIssueModal(bookId, bookTitle) {
    document.getElementById('issue-book-id').value = bookId;
    document.getElementById('issue-book-title').textContent = `Issuing: ${bookTitle}`;
    toggleIssueBookModal();
}

addBookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bookData = {
        title: document.getElementById('book-title').value,
        author: document.getElementById('book-author').value,
        publication: document.getElementById('book-publisher').value,
        ISBN: document.getElementById('book-isbn').value,
        genre: document.getElementById('book-genre').value,
        publicationDate: document.getElementById('book-date').value,
        totalCopies: parseInt(document.getElementById('book-copies').value)
    };

    try {
        const res = await fetch(`${API_URL}/books`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(bookData)
        });

        if (res.ok) {
            alert('Book added successfully');
            toggleAddBookModal();
            addBookForm.reset();
            fetchBooks();
        } else {
            const data = await res.json();
            alert(data.message);
        }
    } catch (err) {
        alert('Failed to add book');
    }
});

addMemberForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const memberData = {
        name: document.getElementById('mem-name').value,
        email: document.getElementById('mem-email').value,
        password: document.getElementById('mem-password').value,
        contact: document.getElementById('mem-contact').value,
        role: 'member'
    };

    try {
        const res = await fetch(`${API_URL}/auth/register`, { // Using register API
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(memberData)
        });

        if (res.ok) {
            alert('Member registered successfully');
            toggleAddMemberModal();
            addMemberForm.reset();
        } else {
            const data = await res.json();
            alert(data.message);
        }
    } catch (err) {
        alert('Failed to register member');
    }
});

issueBookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bookId = document.getElementById('issue-book-id').value;
    const memberEmail = document.getElementById('issue-member-email').value;

    try {
        const res = await fetch(`${API_URL}/transactions/borrow`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ bookId, memberEmail })
        });

        if (res.ok) {
            alert('Book issued successfully!');
            toggleIssueBookModal();
            issueBookForm.reset();
            fetchBooks();
            if (!document.getElementById('view-all-records').classList.contains('hidden')) {
                fetchAllRecords();
            }
        } else {
            const data = await res.json();
            alert(data.message);
        }
    } catch (err) {
        alert('Error issuing book');
    }
});

// View Switching
function switchView(viewName) {
    // Buttons
    document.querySelectorAll('.dashboard-nav button').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`nav-${viewName}`).classList.add('active');

    // Sections
    document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));
    document.getElementById(`view-${viewName}`).classList.remove('hidden');

    // Refresh Data
    if (viewName === 'library') fetchBooks();
    if (viewName === 'my-books') fetchMyBooks();
    if (viewName === 'stats') fetchMyStats();
    if (viewName === 'all-records') fetchAllRecords();
}

async function fetchAllRecords() {
    try {
        const res = await fetch(`${API_URL}/transactions`, { // This endpoint returns ALL for admins
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const transactions = await res.json();

        const tbody = document.getElementById('records-body');

        if (transactions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5">No records found.</td></tr>';
            return;
        }

        tbody.innerHTML = transactions.map(t => `
            <tr>
                <td><strong>${t.member ? t.member.name : 'Unknown'}</strong><br><small>${t.member ? t.member.email : ''}</small></td>
                <td>${t.book ? t.book.title : 'Deleted Book'}</td>
                <td>${new Date(t.issueDate).toLocaleDateString()}</td>
                <td>${new Date(t.dueDate).toLocaleDateString()}</td>
                <td>
                    <span class="status ${t.status === 'Returned' ? 'available' : 'unavailable'}">${t.status}</span>
                </td>
                <td>
                    ${t.status === 'Issued' ? `<button onclick="returnBook('${t._id}')" class="btn-sm">Return</button>` : ''}
                    <button onclick="deleteTransaction('${t._id}')" class="btn-sm btn-danger">Delete</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

async function deleteTransaction(id) {
    if (!confirm('Permanently delete this record?')) return;

    try {
        const res = await fetch(`${API_URL}/transactions/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (res.ok) {
            fetchAllRecords();
        } else {
            alert('Failed to delete');
        }
    } catch (err) {
        alert('Error deleting transaction');
    }
}

async function fetchMyBooks() {
    try {
        const res = await fetch(`${API_URL}/users/profile/books`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const transactions = await res.json();

        const myBooksGrid = document.getElementById('my-books-grid');

        if (transactions.length === 0) {
            myBooksGrid.innerHTML = '<p>You haven\'t borrowed any books yet.</p>';
            return;
        }

        myBooksGrid.innerHTML = transactions.map(t => `
            <div class="book-card" style="border-left-color: ${t.status === 'Returned' ? 'var(--success)' : 'var(--danger)'}">
                <h3>${t.book.title}</h3>
                <div class="book-info">Author: ${t.book.author}</div>
                <div class="book-info">Borrowed: ${new Date(t.issueDate).toLocaleDateString()}</div>
                <div class="book-info">Due: ${new Date(t.dueDate).toLocaleDateString()}</div>
                <div class="status ${t.status === 'Returned' ? 'available' : 'unavailable'}">
                    ${t.status}
                </div>
                ${t.status === 'Issued'
                ? `<button style="margin-top: 10px; width: 100%; background-color: var(--danger)" onclick="returnBook('${t._id}')">Return Book</button>`
                : ''}
            </div>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

async function returnBook(transactionId) {
    if (!confirm('Return this book?')) return;

    try {
        // Since the return API was admin only in the initial plan, let's verify if we need to adjust it or if we kept it restricted.
        // Wait, the original code had `router.post('/return/:id', protect, admin, returnBook);`
        // We need to either make it accessible to members OR make an endpoint for members to return their own books.
        // For this demo, let's assume we want members to return their own books.
        // I will need to update the backend route to allow members to return books if I haven't already.
        // *Self-Correction*: I should check if I can modify the backend to allow members.
        // For now, let's try calling it. If it fails (401), I will fix the backend.

        const res = await fetch(`${API_URL}/transactions/return/${transactionId}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (res.ok) {
            alert('Book returned successfully');
            fetchMyBooks();
        } else {
            const data = await res.json();
            alert(data.message);
        }
    } catch (err) {
        alert('Error returning book');
    }
}

async function fetchMyStats() {
    try {
        const res = await fetch(`${API_URL}/reports/my-stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const stats = await res.json();

        document.getElementById('stat-total').textContent = stats.totalBorrowed;
        document.getElementById('stat-active').textContent = stats.currentLoans;
        document.getElementById('stat-returned').textContent = stats.returnedBooks;
        document.getElementById('stat-genre').textContent = stats.favoriteGenre;
        document.getElementById('stat-book').textContent = stats.favoriteBook;
    } catch (err) {
        console.error(err);
    }
}

// Event Listeners for Filters
searchInput.addEventListener('input', () => { // Debounce could be added here
    fetchBooks();
});

genresFilter.addEventListener('change', fetchBooks);
