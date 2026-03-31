'use client';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Alert, Spinner } from '../../components/ui/Components';
import Link from 'next/link';

export default function LoginPage() {
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email, password);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const quickLogin = async (role) => {
        const creds = {
            admin: { email: 'admin@shims.io', password: 'admin123' },
            engineer: { email: 'engineer@shims.io', password: 'engineer123' },
            user: { email: 'user@shims.io', password: 'user123' },
        };
        setEmail(creds[role].email);
        setPassword(creds[role].password);
        setError('');
        setLoading(true);
        try {
            await login(creds[role].email, creds[role].password);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-logo">🔧</div>
                    <h1 className="auth-title">Welcome to SHIMS</h1>
                    <p className="auth-subtitle">Self-Healing Incident Management System</p>
                </div>

                {error && <Alert type="error">{error}</Alert>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                            id="login-email"
                            type="email"
                            className="form-input"
                            placeholder="your@email.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            className="form-input"
                            placeholder="••••••••"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button
                        id="btn-login"
                        type="submit"
                        className="btn btn-primary w-full btn-lg"
                        disabled={loading}
                        style={{ marginTop: 8 }}
                    >
                        {loading ? <><Spinner />&nbsp; Authenticating...</> : '🔐 Sign In'}
                    </button>
                </form>

                <div className="auth-divider"><span>or quick demo login</span></div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    <button id="quick-admin" className="btn btn-ghost btn-sm" onClick={() => quickLogin('admin')} disabled={loading}>
                        <span>👑</span><span>Admin</span>
                    </button>
                    <button id="quick-engineer" className="btn btn-ghost btn-sm" onClick={() => quickLogin('engineer')} disabled={loading}>
                        <span>🔧</span><span>Engineer</span>
                    </button>
                    <button id="quick-user" className="btn btn-ghost btn-sm" onClick={() => quickLogin('user')} disabled={loading}>
                        <span>👤</span><span>User</span>
                    </button>
                </div>

                <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-muted)' }}>
                    No account?{' '}
                    <Link href="/register" style={{ color: 'var(--accent-cyan)', textDecoration: 'none' }}>
                        Create one
                    </Link>
                </p>
            </div>
        </div>
    );
}
