import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import useFetch from '../lib/useFetch';
import { bindingOf } from '../lib/binding';
import photo from '../assets/library.webp';
import Login from './Login';
import Register from './Register';

const SWING = { type: 'spring', stiffness: 90, damping: 19 };

const narrow = matchMedia('(max-width: 820px)');
const useNarrow = () => useSyncExternalStore(
    (cb) => { narrow.addEventListener('change', cb); return () => narrow.removeEventListener('change', cb); },
    () => narrow.matches
);

/** A spine that slides off the shelf as the pointer comes near. */
const Spine = ({ book, pointerX, index }) => {
    const ref = useRef(null);
    const { cloth, height, width } = bindingOf(book);
    const pull = useTransform(pointerX, (x) => {
        const box = ref.current?.getBoundingClientRect();
        if (!box) return 0;
        const distance = Math.abs(x - (box.left + box.width / 2));
        return -46 * Math.max(0, 1 - distance / 150) ** 1.5;
    });
    const y = useSpring(pull, { stiffness: 260, damping: 22 });

    return (
        <motion.li
            style={{ height: `${height}%`, width }}
            initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }}
            transition={{ ...SWING, delay: 0.25 + index * 0.035 }}
        >
            <motion.span ref={ref} className="spine" style={{ y, '--cloth': cloth }}><span>{book.title}</span></motion.span>
        </motion.li>
    );
};

export default function Welcome() {
    const { pathname } = useLocation();
    const mode = pathname === '/login' ? 'login' : pathname === '/register' ? 'register' : 'welcome';
    const isNarrow = useNarrow();
    const reduced = useReducedMotion();
    const { data: books } = useFetch('/books');

    // The lamp: a pool of light over the dark photo that follows the pointer.
    const lampX = useMotionValue(window.innerWidth * 0.7);
    const lampY = useMotionValue(window.innerHeight * 0.35);
    const pointerX = useMotionValue(-1000);
    const x = useSpring(lampX, { stiffness: 70, damping: 18 });
    const y = useSpring(lampY, { stiffness: 70, damping: 18 });

    useEffect(() => {
        if (mode === 'welcome') return;
        // Hang the lamp over whichever half still shows the photo.
        lampX.set(window.innerWidth * (isNarrow ? 0.5 : mode === 'login' ? 0.75 : 0.25));
        lampY.set(window.innerHeight * (isNarrow ? 0.12 : 0.42));
    }, [mode, isNarrow, lampX, lampY]);

    const move = (e) => {
        if (e.pointerType === 'touch') return;
        pointerX.set(e.clientX);
        lampX.set(e.clientX);
        lampY.set(e.clientY);
    };

    const panel = isNarrow
        ? { welcome: { x: 0, y: '105%' }, login: { x: 0, y: 0 }, register: { x: 0, y: 0 } }
        : { welcome: { x: '-105%', y: 0 }, login: { x: 0, y: 0 }, register: { x: '100%', y: 0 } };
    const photoShift = { welcome: '0%', login: '7%', register: '-7%' };

    return (
        <div className="welcome" onPointerMove={move} onPointerLeave={() => pointerX.set(-1000)}>
            <motion.div className="photo" initial={{ scale: 1.3 }} animate={{ scale: 1.16, x: photoShift[mode] }} transition={{ ...SWING, scale: { duration: 2.2, ease: [0.2, 0.8, 0.2, 1] } }}>
                <img src={photo} alt="" />
            </motion.div>
            {/* One dark sheet with a hole of light. Only its position changes, so moving it is cheap. */}
            <motion.div className="darkness" style={{ x, y }} />
            <motion.div className="scrim" animate={{ opacity: mode === 'welcome' ? 1 : 0 }} transition={{ duration: 0.6 }} />

            <AnimatePresence initial>
                {mode === 'welcome' && (
                    <motion.main key="hero" className="hero" exit={{ opacity: 0, x: isNarrow ? 0 : '35vw', transition: { duration: 0.45, ease: [0.5, 0, 0.8, 0.4] } }}>
                        <h1 aria-label="Welcome to the library">
                            {['Welcome', 'to the library'].map((line, i) => (
                                <span className="line" key={line} aria-hidden="true">
                                    <motion.span initial={{ y: '110%', rotate: 4 }} animate={{ y: 0, rotate: 0 }} transition={{ ...SWING, delay: 0.1 + i * 0.12 }}>{line}</motion.span>
                                </span>
                            ))}
                        </h1>
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }}>
                            <p>LibraSys keeps the catalogue, the loans and the due dates in one place.</p>
                            <div className="hero-actions">
                                <Link to="/login" className="btn big">Member login</Link>
                                <Link to="/login?as=admin" className="btn big glass">Admin login</Link>
                            </div>
                            <p className="hero-join">New here? <Link to="/register">Create an account</Link></p>
                        </motion.div>
                    </motion.main>
                )}
            </AnimatePresence>

            <div className="shelf" aria-hidden="true">
                <ul>
                    <AnimatePresence>
                        {mode === 'welcome' && books?.slice(0, 40).map((book, i) => (
                            <Spine key={book.id} book={book} index={i} pointerX={pointerX} />
                        ))}
                    </AnimatePresence>
                </ul>
            </div>

            <motion.section className="panel" inert={mode === 'welcome'} initial={false} animate={panel[mode]} transition={reduced ? { duration: 0 } : SWING}>
                <Link to="/" className="back"><ArrowLeft size={18} />Back</Link>
                <AnimatePresence mode="wait" initial={false}>
                    {mode !== 'welcome' && (
                        <motion.div key={mode} className="panel-form"
                            initial={{ opacity: 0, x: mode === 'login' ? -60 : 60 }} animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
                            {mode === 'login' ? <Login /> : <Register />}
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.section>
        </div>
    );
}
