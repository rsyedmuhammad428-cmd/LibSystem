import { useState } from 'react';
import { Lamp, LampDesk } from 'lucide-react';

export default function ThemeToggle() {
    const [theme, setTheme] = useState(document.documentElement.dataset.theme);
    const next = theme === 'dark' ? 'light' : 'dark';

    const toggle = (e) => {
        const apply = () => {
            document.documentElement.dataset.theme = next;
            localStorage.setItem('theme', next);
            setTheme(next);
        };
        const box = e.currentTarget.getBoundingClientRect();
        document.documentElement.style.setProperty('--flip-x', `${box.left + box.width / 2}px`);
        document.documentElement.style.setProperty('--flip-y', `${box.top + box.height / 2}px`);
        if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            document.startViewTransition(apply);
        } else {
            apply();
        }
    };

    return (
        <button type="button" className="icon-btn" onClick={toggle} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
            {theme === 'dark' ? <LampDesk size={20} /> : <Lamp size={20} />}
        </button>
    );
}
