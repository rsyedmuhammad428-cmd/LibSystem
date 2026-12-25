import { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeftRight, BookOpen, Database, LayoutDashboard, LibraryBig, LogOut, Users } from 'lucide-react';
import AuthContext from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

const ADMIN_LINKS = [
    ['/', 'Overview', LayoutDashboard],
    ['/catalogue', 'Catalogue', LibraryBig],
    ['/loans', 'Loans', ArrowLeftRight],
    ['/members', 'Members', Users],
    ['/database', 'Database', Database]
];
const MEMBER_LINKS = [
    ['/', 'My books', BookOpen],
    ['/catalogue', 'Catalogue', LibraryBig]
];

export default function Navbar() {
    const { user, logout } = useContext(AuthContext);
    const links = user?.role === 'admin' ? ADMIN_LINKS : MEMBER_LINKS;

    return (
        <header className="sidebar">
            <span className="brand"><img src="/book.svg" alt="" width="32" height="32" />LibraSys</span>
            <nav aria-label="Main">
                {links.map(([to, label, Icon]) => (
                    <NavLink key={to} to={to} end className="nav-link">
                        {({ isActive }) => (
                            <>
                                {isActive && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                                <Icon size={19} aria-hidden="true" /><span>{label}</span>
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>
            <div className="sidebar-foot">
                <div className="whoami">
                    <strong>{user?.name}</strong>
                    <span>{user?.role === 'admin' ? 'Librarian' : 'Member'}</span>
                </div>
                <ThemeToggle />
                <button type="button" className="icon-btn" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={20} /></button>
            </div>
        </header>
    );
}
