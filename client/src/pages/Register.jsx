import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { errorMessage } from '../api/axios';
import Field from '../components/Field';

export default function Register() {
    const { register } = useContext(AuthContext);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            await register(Object.fromEntries(new FormData(e.target)));
        } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="form">
            <h2>Create an account</h2>
            <Field label="Full name" name="name" autoComplete="name" maxLength={120} required />
            <Field label="Email" name="email" type="email" autoComplete="email" required />
            <Field label="Password" hint="(at least 8 characters)" name="password" type="password" autoComplete="new-password" minLength={8} required />
            <Field label="Contact number" hint="(optional)" name="contact" type="tel" autoComplete="tel" maxLength={40} />
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit" className="btn big" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
            <p className="swap">Already a member? <Link to="/login">Log in</Link></p>
        </form>
    );
}
