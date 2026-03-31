'use client';
import { useAuth } from '../../context/AuthContext';
import Sidebar from './Sidebar';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function AppLayout({ children, title, subtitle, actions }) {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) router.push('/login');
    }, [user, loading, router]);

    if (loading) {
        return (
            <div className="loading-overlay" style={{ minHeight: '100vh' }}>
                <div className="spinner" style={{ width: 32, height: 32 }}></div>
                <div className="loading-text">Loading SHIMS...</div>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="app-layout">
            <Sidebar />
            <div className="main-content">
                <header className="topbar">
                    <div>
                        <h1 className="topbar-title">{title}</h1>
                        {subtitle && <div className="topbar-sub">{subtitle}</div>}
                    </div>
                    {actions && <div className="topbar-actions">{actions}</div>}
                </header>
                <main className="page-content">{children}</main>
            </div>
        </div>
    );
}
