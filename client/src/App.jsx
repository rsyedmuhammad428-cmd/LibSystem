import { lazy, Suspense, useContext, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import AuthContext, { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Welcome from './pages/Welcome';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Catalogue = lazy(() => import('./pages/Catalogue'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Members = lazy(() => import('./pages/Members'));
const MyBooks = lazy(() => import('./pages/MyBooks'));
const Database = lazy(() => import('./pages/Database'));

const Pages = ({ isAdmin }) => {
    const location = useLocation();
    return (
        <AnimatePresence mode="wait">
            <motion.main
                key={location.pathname} className="page"
                initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
            >
                <Suspense fallback={null}>
                    <Routes location={location}>
                        <Route path="/catalogue" element={<Catalogue />} />
                        {isAdmin ? (
                            <>
                                <Route path="/" element={<Dashboard />} />
                                <Route path="/loans" element={<Transactions />} />
                                <Route path="/members" element={<Members />} />
                                <Route path="/database" element={<Database />} />
                            </>
                        ) : (
                            <Route path="/" element={<MyBooks />} />
                        )}
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </Suspense>
            </motion.main>
        </AnimatePresence>
    );
};

const Screens = () => {
    const { user } = useContext(AuthContext);
    const reduced = useReducedMotion();
    // A page refresh while signed in opens directly; only signing in plays the lamp reveal.
    const [cameFromWelcome, setCameFromWelcome] = useState(!user);
    if (!user && !cameFromWelcome) setCameFromWelcome(true);

    return (
        <AnimatePresence>
            {user ? (
                <motion.div
                    key="app" className="shell"
                    initial={cameFromWelcome && !reduced ? { clipPath: 'circle(0% at 25% 60%)' } : false}
                    animate={{ clipPath: 'circle(150% at 25% 60%)', transitionEnd: { clipPath: 'none' } }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1, ease: [0.6, 0, 0.2, 1] }}
                >
                    <Navbar />
                    <Pages isAdmin={user.role === 'admin'} />
                </motion.div>
            ) : (
                // Stays underneath, unfaded, while the app opens over it.
                <motion.div key="welcome" exit={{ opacity: 0.999 }} transition={{ duration: reduced ? 0 : 1 }}>
                    <Welcome />
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default function App() {
    return (
        <MotionConfig reducedMotion="user">
            <BrowserRouter>
                <AuthProvider>
                    <ToastProvider>
                        <Screens />
                    </ToastProvider>
                </AuthProvider>
            </BrowserRouter>
        </MotionConfig>
    );
}
