import { bindingOf } from '../lib/binding';

const EMBLEMS = [
    <g key="0"><circle cx="50" cy="50" r="38" /><circle cx="50" cy="50" r="26" /><circle cx="50" cy="50" r="14" /></g>,
    <g key="1"><path d="M14 88V50a36 36 0 0 1 72 0v38M28 88V50a22 22 0 0 1 44 0v38M42 88V50a8 8 0 0 1 16 0v38" /></g>,
    <g key="2"><path d="M50 8 92 50 50 92 8 50ZM50 26 74 50 50 74 26 50Z" /></g>,
    <g key="3"><path d="M50 10v80M10 50h80M22 22l56 56M78 22 22 78" /><circle cx="50" cy="50" r="16" /></g>
];

/** A cloth-bound cover drawn from the book's own data, so every title has one. */
export default function BookCover({ book }) {
    const { cloth, emblem } = bindingOf(book);
    return (
        <span className="cover" style={{ '--cloth': cloth }}>
            <span className="cover-title">{book.title}</span>
            <svg viewBox="0 0 100 100" aria-hidden="true">{EMBLEMS[emblem]}</svg>
            <span className="cover-author">{book.authors}</span>
        </span>
    );
}
