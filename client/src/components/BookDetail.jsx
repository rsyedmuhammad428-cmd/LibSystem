import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Pencil, Trash2, X } from 'lucide-react';
import { formatDate } from '../lib/format';
import { bindingOf } from '../lib/binding';
import BookCover from './BookCover';
import Modal from './Modal';

/** The book itself opens: the cover swings on its spine to show the endpaper and first page. */
export default function BookDetail({ book, isAdmin, onClose, onIssue, onEdit, onDelete }) {
    const reduced = useReducedMotion();
    const swing = { delay: reduced ? 0 : 0.35, duration: reduced ? 0 : 1, ease: [0.5, 0, 0.15, 1] };

    return (
        <Modal title={book.title} onClose={onClose} bare>
            <motion.div className="open-book" initial={{ '--shift': 0, scale: 0.85 }} animate={{ '--shift': 1, scale: 1 }}
                transition={{ '--shift': swing, scale: { type: 'spring', stiffness: 260, damping: 26 } }}>
                <motion.div className="open-cover" style={{ '--cloth': bindingOf(book).cloth }}
                    initial={{ rotateY: 0 }} animate={{ rotateY: -180 }} transition={swing}>
                    <div className="face front"><BookCover book={book} /></div>
                    <div className="face endpaper">
                        <div className="slip">
                            <h3>Copies</h3>
                            <ul>
                                {Array.from({ length: Math.min(book.totalCopies, 24) }, (_, i) => (
                                    <li key={i} className={i < book.availableCopies ? 'in' : 'out'} />
                                ))}
                            </ul>
                            <p>{book.totalCopies === 0
                                ? 'Retired from the collection'
                                : `${book.availableCopies} of ${book.totalCopies} on the shelf`}</p>
                        </div>
                    </div>
                </motion.div>
                <article className="leaf">
                    <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
                    <h2>{book.title}</h2>
                    <p className="leaf-author">{book.authors}</p>
                    <dl>
                        <dt>Category</dt><dd>{book.category}</dd>
                        <dt>Publisher</dt><dd>{book.publisher}</dd>
                        <dt>Published</dt><dd>{formatDate(book.publishedOn)}</dd>
                        <dt>ISBN</dt><dd>{book.isbn}</dd>
                        <dt>Available</dt><dd>{book.availableCopies} of {book.totalCopies}</dd>
                    </dl>
                    {isAdmin ? (
                        <div className="leaf-actions">
                            <button type="button" className="btn" onClick={onIssue} disabled={!book.availableCopies}><ArrowUpRight size={18} />Issue book</button>
                            <button type="button" className="btn quiet" onClick={onEdit}><Pencil size={17} />Edit</button>
                            <button type="button" className="btn quiet" onClick={onDelete}><Trash2 size={17} />Delete</button>
                        </div>
                    ) : (
                        <p className="leaf-note">{book.availableCopies
                            ? 'To borrow this book, ask at the library desk.'
                            : 'Every copy is on loan at the moment.'}</p>
                    )}
                </article>
            </motion.div>
        </Modal>
    );
}
