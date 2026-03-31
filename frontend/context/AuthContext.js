'use client';
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../lib/api';
import { useRouter } from 'next/navigation';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const loadUser = useCallback(async () => {
        const token = localStorage.getItem('shims_token');
        if (!token) { setLoading(false); return; }
        try {
            const me = await authAPI.me();
            setUser(me);
        } catch {
            localStorage.removeItem('shims_token');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadUser(); }, [loadUser]);

    const login = async (email, password) => {
        const { token, user } = await authAPI.login({ email, password });
        localStorage.setItem('shims_token', token);
        setUser(user);
        router.push('/dashboard');
    };

    const register = async (name, email, password, role) => {
        const { token, user } = await authAPI.register({ name, email, password, role });
        localStorage.setItem('shims_token', token);
        setUser(user);
        router.push('/dashboard');
    };

    const logout = () => {
        localStorage.removeItem('shims_token');
        setUser(null);
        router.push('/login');
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
};
