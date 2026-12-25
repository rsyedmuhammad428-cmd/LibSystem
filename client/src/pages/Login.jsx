import { useContext, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import AuthContext from '../context/AuthContext';
import { errorMessage } from '../api/axios';
import Field from '../components/Field';

const ROLES = [['member', 'Member', BookOpen], ['admin', 'Admin', ShieldCheck]];

export default function Login() {
    const { login } = useContext(AuthContext);
    const [params, setParams] = useSearchParams();
    const role = params.get('as') === 'admin' ? 'admin' : 'member';
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const choose = (next) => {
        setError('');
        setParams(next === 'admin' ? { as: 'admin' } : {}, { replace: true });
    };

    const submit = async (e) => {
        e.preventDefault();
        const { email, password } = Object.fromEntries(new FormData(e.target));
        setBusy(true);
        setError('');
        try {
            const actual = await login(email, password, role);
            if (actual === role) return;
            setError(actual === 'admin'
                ? 'This is an admin account. Choose Admin above to log in.'
                : 'This is a member account, so it can’t log in as admin.');
        } catch (err) {
            setError(errorMessage(err));
        }
        setBusy(false);
    };

    return (
        <form onSubmit={submit} className="form">
            <h2>{role === 'admin' ? 'Admin login' : 'Member login'}</h2>
            <div className="segments login-as" role="group" aria-label="Log in as">
                {ROLES.map(([key, label, Icon]) => (
                    <button key={key} type="button" aria-pressed={role === key} onClick={() => choose(key)}>
                        {role === key && <motion.span layoutId="login-as" className="segment-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                        <span><Icon size={18} aria-hidden="true" />{label}</span>
                    </button>
                ))}
            </div>
            <Field label="Email" name="email" type="email" autoComplete="email" required />
            <Field label="Password" name="password" type="password" autoComplete="current-password" required />
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit" className="btn big" disabled={busy}>{busy ? 'Logging in…' : `Log in as ${role}`}</button>
            <p className="swap">{role === 'admin'
                ? 'Admins add, issue and delete books.'
                : <>New here? <Link to="/register">Create an account</Link></>}</p>
        </form>
    );
}
