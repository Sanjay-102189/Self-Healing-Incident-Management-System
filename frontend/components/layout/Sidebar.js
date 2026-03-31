'use client';
import { useAuth } from '../../context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';

const NAV = [
    { href: '/dashboard', icon: '📊', label: 'Dashboard', roles: ['user', 'engineer', 'admin'] },
    { href: '/incidents', icon: '🚨', label: 'Incidents', roles: ['user', 'engineer', 'admin'] },
    { href: '/incidents/new', icon: '➕', label: 'New Incident', roles: ['user', 'engineer', 'admin'] },
    { href: '/automation', icon: '🤖', label: 'Automation Logs', roles: ['engineer', 'admin'] },
    { href: '/rules', icon: '⚙️', label: 'Healing Rules', roles: ['engineer', 'admin'] },
    { href: '/admin', icon: '👑', label: 'Admin Panel', roles: ['admin'] },
];

export default function Sidebar() {
    const { user, logout } = useAuth();
    const pathname = usePathname();
    const [openCount, setOpenCount] = useState(0);

    useEffect(() => {
        const fetchCount = async () => {
            try {
                const { incidentsAPI } = await import('../../lib/api');
                const data = await incidentsAPI.list({ status: 'open', limit: 1 });
                setOpenCount(data.total || 0);
            } catch { }
        };
        if (user) fetchCount();
        const interval = setInterval(() => { if (user) fetchCount(); }, 15000);
        return () => clearInterval(interval);
    }, [user]);

    const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
    const allowedNav = NAV.filter(n => n.roles.includes(user?.role));

    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                <div className="logo-mark">
                    <div className="logo-icon">🔧</div>
                    <div className="logo-text">
                        <span className="logo-title">SHIMS</span>
                        <span className="logo-sub">Self-Healing Platform</span>
                    </div>
                </div>
            </div>

            <nav className="sidebar-nav">
                <div className="nav-section-title">Navigation</div>
                {allowedNav.map(item => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`nav-item ${pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href) && item.href !== '/incidents/new') ? 'active' : ''}`}
                    >
                        <span className="nav-icon">{item.icon}</span>
                        <span>{item.label}</span>
                        {item.href === '/incidents' && openCount > 0 && (
                            <span className="nav-badge">{openCount > 99 ? '99+' : openCount}</span>
                        )}
                    </Link>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="user-card">
                    <div className="user-avatar">{initials}</div>
                    <div className="user-info">
                        <div className="user-name">{user?.name}</div>
                        <span className={`user-role-badge ${user?.role}`}>{user?.role}</span>
                    </div>
                    <button className="btn-logout" onClick={logout} title="Logout">⏻</button>
                </div>
            </div>
        </aside>
    );
}
