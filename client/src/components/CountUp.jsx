import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

/** A number that counts up to its value when it first appears or changes. */
export default function CountUp({ value, format = String }) {
    const ref = useRef(null);
    const shown = useRef(0);
    const reduced = useReducedMotion();

    useEffect(() => {
        const controls = animate(shown.current, value, {
            duration: reduced ? 0 : 0.9,
            ease: [0.2, 0.8, 0.2, 1],
            onUpdate: (v) => {
                shown.current = v;
                // stop() can fire one last update after the element is gone
                if (ref.current) ref.current.textContent = format(v === value ? v : Math.round(v));
            }
        });
        return () => controls.stop();
    }, [value, format, reduced]);

    return <span ref={ref}>{format(0)}</span>;
}
