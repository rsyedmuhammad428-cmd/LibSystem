import { useState } from 'react';
import { errorMessage } from '../api/axios';
import Modal from './Modal';

/** A modal form. onSubmit gets the field values; if it throws, the message shows and the form stays open. */
export default function FormModal({ title, action, danger, onSubmit, onClose, children }) {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            await onSubmit(Object.fromEntries(new FormData(e.target)));
        } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
        }
    };

    return (
        <Modal title={title} onClose={onClose}>
            <form onSubmit={submit} className="form">
                {children}
                {error && <p className="error" role="alert">{error}</p>}
                <div className="form-actions">
                    <button type="button" className="btn quiet" onClick={onClose}>Cancel</button>
                    <button type="submit" className={danger ? 'btn danger' : 'btn'} disabled={busy}>{action}</button>
                </div>
            </form>
        </Modal>
    );
}
