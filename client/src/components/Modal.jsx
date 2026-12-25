import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';

/** Native modal dialog (focus trap, Escape, inert page). Render inside <AnimatePresence>. */
export default function Modal({ title, onClose, bare = false, children }) {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog.open) dialog.showModal();
    }, []);

    return (
        <motion.dialog
            ref={ref} className={bare ? 'modal bare' : 'modal'} aria-label={title}
            onCancel={(e) => { e.preventDefault(); onClose(); }}
            onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
        >
            {bare ? children : (
                <motion.div className="modal-body" initial={{ y: 40, scale: 0.96 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }}>
                    <header>
                        <h2>{title}</h2>
                        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
                    </header>
                    {children}
                </motion.div>
            )}
        </motion.dialog>
    );
}
