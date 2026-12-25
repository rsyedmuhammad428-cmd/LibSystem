import { createContext, useCallback, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

const readStoredUser = () => {
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        // Sessions from the old MongoDB version have no numeric id.
        return localStorage.getItem('token') && Number.isInteger(user?.id) ? user : null;
    } catch {
        return null;
    }
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(readStoredUser);

    const start = ({ token, ...userData }) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
    };
    /** Signs in only if the account has the expected role. Returns the account's real role. */
    const login = async (email, password, role) => {
        const { data } = await api.post('/auth/login', { email, password });
        if (data.role === role) start(data);
        return data.role;
    };
    const register = async (form) => start((await api.post('/auth/register', form)).data);
    const logout = useCallback(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    }, []);

    useEffect(() => {
        window.addEventListener('session-expired', logout);
        return () => window.removeEventListener('session-expired', logout);
    }, [logout]);

    return (
        <AuthContext.Provider value={{ user, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
