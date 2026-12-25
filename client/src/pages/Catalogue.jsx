import { useContext, useDeferredValue, useState } from 'react';
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Plus, Search } from 'lucide-react';
import useFetch from '../lib/useFetch';
import api from '../api/axios';
import AuthContext from '../context/AuthContext';
import ToastContext from '../context/ToastContext';
import BookCover from '../components/BookCover';
import BookDetail from '../components/BookDetail';
import FormModal from '../components/FormModal';
import Field from '../components/Field';
import { formatDate, isoDay, plural } from '../lib/format';

/** A cover that tilts toward the pointer, with a sheen that slides across the cloth. */
const BookCard = ({ book, onOpen }) => {
    const px = useMotionValue(0.5);
    const py = useMotionValue(0.5);
    const spring = { stiffness: 220, damping: 18 };
    const rotateY = useSpring(useTransform(px, [0, 1], [-16, 16]), spring);
    const rotateX = useSpring(useTransform(py, [0, 1], [12, -12]), spring);
    const sheenX = useTransform(px, (v) => `${v * 100}%`);
    const sheenY = useTransform(py, (v) => `${v * 100}%`);
    const sheen = useMotionTemplate`radial-gradient(circle at ${sheenX} ${sheenY}, rgb(255 255 255 / 0.28), transparent 55%)`;

    const move = (e) => {
        if (e.pointerType === 'touch') return;
        const box = e.currentTarget.getBoundingClientRect();
        px.set((e.clientX - box.left) / box.width);
        py.set((e.clientY - box.top) / box.height);
    };
    const reset = () => { px.set(0.5); py.set(0.5); };

    return (
        <motion.li layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3 }}>
            <button type="button" className="book" onClick={onOpen} onPointerMove={move} onPointerLeave={reset}
                aria-label={`${book.title} by ${book.authors}, ${book.availableCopies} of ${book.totalCopies} available`}>
                <motion.span className="book-3d" style={{ rotateX, rotateY }}>
                    <BookCover book={book} />
                    <motion.span className="sheen" style={{ backgroundImage: sheen }} />
                </motion.span>
                <span className={book.availableCopies ? 'stock' : 'stock none'}>
                    {book.availableCopies ? `${book.availableCopies} of ${book.totalCopies} available` : book.totalCopies ? 'All on loan' : 'Retired'}
                </span>
            </button>
        </motion.li>
    );
};

const BookForm = ({ book, categories, onSaved, onClose }) => {
    const save = async (form) => {
        const body = { ...form, totalCopies: Number(form.totalCopies) };
        const { data } = book ? await api.put(`/books/${book.id}`, body) : await api.post('/books', body);
        onSaved(book ? `“${data.title}” saved` : `“${data.title}” added to the catalogue`);
    };
    return (
        <FormModal title={book ? 'Edit book' : 'Add a book'} action={book ? 'Save changes' : 'Add book'} onSubmit={save} onClose={onClose}>
            <div className="fields">
                <Field wide label="Title" name="title" defaultValue={book?.title} maxLength={300} required autoFocus />
                <Field wide label="Authors" hint="(separate several with commas)" name="authors" defaultValue={book?.authors} required />
                <Field label="Publisher" name="publisher" defaultValue={book?.publisher} maxLength={160} required />
                <Field label="Category" name="category" defaultValue={book?.category} maxLength={80} list="category-list" required />
                <Field label="ISBN" hint="(10 or 13 digits)" name="isbn" defaultValue={book?.isbn} maxLength={20} required />
                <Field label="Published" name="publishedOn" type="date" defaultValue={book?.publishedOn} required />
                <Field label="Copies" name="totalCopies" type="number" min={book ? 0 : 1} max={1000} defaultValue={book?.totalCopies ?? 1} required />
            </div>
            <datalist id="category-list">{categories?.map((c) => <option key={c} value={c} />)}</datalist>
        </FormModal>
    );
};

const IssueForm = ({ book, onSaved, onClose }) => {
    const { data: users } = useFetch('/users');
    const issue = async ({ memberEmail, dueDate }) => {
        const { data } = await api.post('/transactions/borrow', { bookId: book.id, memberEmail, dueDate });
        onSaved(`“${book.title}” issued to ${data.memberName}, due ${formatDate(data.dueDate)}`);
    };
    return (
        <FormModal title={`Issue “${book.title}”`} action="Issue book" onSubmit={issue} onClose={onClose}>
            <Field label="Member email" name="memberEmail" type="email" list="member-list" autoComplete="off" required autoFocus />
            <datalist id="member-list">
                {users?.filter((u) => u.role === 'member').map((u) => <option key={u.id} value={u.email}>{u.name}</option>)}
            </datalist>
            <Field label="Due date" name="dueDate" type="date" min={isoDay()} defaultValue={isoDay(7)} required />
        </FormModal>
    );
};

export default function Catalogue() {
    const { user } = useContext(AuthContext);
    const toast = useContext(ToastContext);
    const isAdmin = user?.role === 'admin';
    const [keyword, setKeyword] = useState('');
    const [category, setCategory] = useState('');
    const [available, setAvailable] = useState(false);
    const [open, setOpen] = useState(null); // { view: 'detail' | 'form' | 'issue' | 'delete', book? }

    const query = new URLSearchParams({ keyword: useDeferredValue(keyword), category, available });
    const books = useFetch(`/books?${query}`);
    const categories = useFetch('/books/categories');

    const close = () => setOpen(null);
    const saved = (message) => {
        close();
        toast(message);
        books.reload();
        categories.reload();
    };
    const book = open?.book;

    return (
        <>
            <div className="page-head">
                <h1>Catalogue</h1>
                {isAdmin && <button type="button" className="btn" onClick={() => setOpen({ view: 'form' })}><Plus size={18} />Add book</button>}
            </div>

            <div className="filters">
                <label className="search">
                    <Search size={18} aria-hidden="true" />
                    <input type="search" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Title, author or ISBN" aria-label="Search the catalogue" />
                </label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
                    <option value="">All categories</option>
                    {categories.data?.map((c) => <option key={c}>{c}</option>)}
                </select>
                <label className="check"><input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />Available now</label>
                {books.data && <span className="count" role="status">{plural(books.data.length, 'title')}</span>}
            </div>

            {books.error && <p className="error" role="alert">{books.error}</p>}
            {books.data?.length === 0 && <p className="empty">No books match. Try a shorter search or another category.</p>}

            <ul className="books">
                <AnimatePresence mode="popLayout">
                    {books.data?.map((b) => <BookCard key={b.id} book={b} onOpen={() => setOpen({ view: 'detail', book: b })} />)}
                </AnimatePresence>
            </ul>

            <AnimatePresence>
                {open?.view === 'detail' && (
                    <BookDetail key="detail" book={book} isAdmin={isAdmin} onClose={close}
                        onIssue={() => setOpen({ view: 'issue', book })}
                        onEdit={() => setOpen({ view: 'form', book })}
                        onDelete={() => setOpen({ view: 'delete', book })} />
                )}
                {open?.view === 'form' && <BookForm key="form" book={book} categories={categories.data} onSaved={saved} onClose={close} />}
                {open?.view === 'issue' && <IssueForm key="issue" book={book} onSaved={saved} onClose={close} />}
                {open?.view === 'delete' && (
                    <FormModal key="delete" title="Delete this book?" action="Delete book" danger onClose={close}
                        onSubmit={async () => { await api.delete(`/books/${book.id}`); saved(`“${book.title}” deleted`); }}>
                        <p>“{book.title}” and its {plural(book.totalCopies, 'copy', 'copies')} will be removed from the catalogue. This can’t be undone.</p>
                    </FormModal>
                )}
            </AnimatePresence>
        </>
    );
}
