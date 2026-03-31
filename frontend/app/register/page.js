'use client';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Alert, Spinner } from '../../components/ui/Components';
import Link from 'next/link';

export default function RegisterPage() {
    const { register } = useAuth();
    const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await register(form.name, form.email, form.password, form.role);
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
                    <div className="auth-logo">⚡</div>
                    <h1 className="auth-title">Create Account</h1>
                    <p className="auth-subtitle">Join the SHIMS Platform</p>
                </div>

                {error && <Alert type="error">{error}</Alert>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input id="reg-name" type="text" className="form-input" placeholder="John Doe"
                            value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input id="reg-email" type="email" className="form-input" placeholder="john@company.com"
                            value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input id="reg-password" type="password" className="form-input" placeholder="Min 6 characters"
                            value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={6} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Role</label>
                        <select id="reg-role" className="form-select" value={form.role}
                            onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                            <option value="user">👤 User - Report incidents</option>
                            <option value="engineer">🔧 Engineer - Manage & resolve</option>
                        </select>
                    </div>
                    <button id="btn-register" type="submit" className="btn btn-primary w-full btn-lg" disabled={loading} style={{ marginTop: 8 }}>
                        {loading ? <><Spinner />&nbsp; Creating account...</> : '🚀 Create Account'}
                    </button>
                </form>

                <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-muted)' }}>
                    Already have an account?{' '}
                    <Link href="/login" style={{ color: 'var(--accent-cyan)', textDecoration: 'none' }}>Sign in</Link>
                </p>
            </div>
        </div>
    );
}
