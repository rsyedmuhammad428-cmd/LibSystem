import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api/axios';

/**
 * GET a path. Keeps showing the previous data while a new request is running.
 * With `every` (ms) it asks again that long after each answer, while the tab is visible.
 */
export default function useFetch(path, { every } = {}) {
    const [state, setState] = useState({ data: null, error: '' });
    const [version, setVersion] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let timer;
        const again = () => {
            if (!every || controller.signal.aborted) return;
            timer = setTimeout(() => (document.hidden ? again() : setVersion((v) => v + 1)), every);
        };
        api.get(path, { signal: controller.signal })
            .then((res) => setState({ data: res.data, error: '' }))
            .catch((err) => {
                if (!controller.signal.aborted) setState((s) => ({ ...s, error: errorMessage(err) }));
            })
            .finally(again);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [path, version, every]);

    const reload = useCallback(() => setVersion((v) => v + 1), []);
    return { ...state, reload };
}
