import { createContext, useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, TriangleAlert } from 'lucide-react';

const ToastContext = createContext();
let nextId = 0;

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const toast = useCallback((text, kind = 'ok') => {
        const id = ++nextId;
        setToasts((all) => [...all.slice(-2), { id, text, kind }]);
        setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), 5000);
    }, []);

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <div className="toasts" role="status">
                <AnimatePresence>
                    {toasts.map((t) => (
                        <motion.div
                            key={t.id} layout className={`toast ${t.kind}`}
                            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}
                        >
                            {t.kind === 'ok' ? <Check size={18} /> : <TriangleAlert size={18} />}
                            {t.text}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
};

export default ToastContext;
