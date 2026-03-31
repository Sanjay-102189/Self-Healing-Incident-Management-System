'use client';
import { useState, useEffect, useCallback } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { analyticsAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { RingChart, ProgressBar, Spinner, EmptyState } from '../../components/ui/Components';

export default function AdminPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('overview');

    const load = useCallback(async () => {
        try {
            const [dashData, usersData] = await Promise.all([analyticsAPI.dashboard(), analyticsAPI.users()]);
            setStats(dashData);
            setUsers(usersData);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    if (user?.role !== 'admin') {
        return (
            <AppLayout title="Admin Panel">
                <div className="empty-state">
                    <div className="empty-state-icon">🔒</div>
                    <h3>Access Denied</h3>
                    <p>This page is restricted to administrators only.</p>
                </div>
            </AppLayout>
        );
    }

    if (loading) return (
        <AppLayout title="Admin Panel">
            <div className="loading-overlay"><Spinner size={32} /></div>
        </AppLayout>
    );

    const byStatusMap = (stats?.byStatus || []).reduce((m, s) => { m[s.status] = s.count; return m; }, {});
    const bySevMap = (stats?.bySeverity || []).reduce((m, s) => { m[s.severity] = s.count; return m; }, {});
    const sevColor = { critical: '#ff3366', high: '#ff6b35', medium: '#ffd60a', low: '#00ff88' };
    const statusColor = { open: '#ff6b35', auto_resolving: '#00d4ff', resolved: '#00ff88', closed: '#475569', failed: '#ff3366' };

    return (
        <AppLayout title="Admin Control Center" subtitle="Platform governance & system analytics">
            <div className="tabs mb-6">
                {['overview', 'automation', 'users', 'comparison'].map(t => (
                    <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                        {t === 'overview' ? '📊 Overview' : t === 'automation' ? '🤖 Auto-Healing' : t === 'users' ? '👥 Users' : '⚖️ Comparison'}
                    </button>
                ))}
            </div>

            {tab === 'overview' && (
                <>
                    <div className="grid-4 mb-6">
                        {[
                            { icon: '🚨', label: 'Total Incidents', value: stats?.total || 0, iconBg: 'rgba(255,107,53,0.15)', color: '#ff6b35' },
                            { icon: '🤖', label: 'Auto-Resolved', value: stats?.autoResolved || 0, iconBg: 'rgba(0,212,255,0.12)', color: '#00d4ff' },
                            { icon: '👷', label: 'Manual Resolved', value: stats?.manualResolved || 0, iconBg: 'rgba(124,58,237,0.12)', color: '#a78bfa' },
                            { icon: '⏱️', label: 'Avg Resolution', value: `${stats?.avgResolutionTime || 0}m`, iconBg: 'rgba(0,255,136,0.1)', color: '#00ff88' },
                        ].map(s => (
                            <div key={s.label} className="stat-card" style={{ '--stat-color': s.color }}>
                                <div className="stat-icon" style={{ background: s.iconBg }}>{s.icon}</div>
                                <div className="stat-value">{s.value}</div>
                                <div className="stat-label">{s.label}</div>
                            </div>
                        ))}
                    </div>

                    <div className="grid-2 mb-6">
                        <div className="card">
                            <div className="section-title">📈 Status Distribution</div>
                            {['open', 'auto_resolving', 'resolved', 'closed', 'failed'].map(status => (
                                <div key={status} className="mb-3">
                                    <div className="flex justify-between mb-1">
                                        <span style={{ fontSize: 12, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{status.replace('_', ' ')}</span>
                                        <span style={{ fontSize: 12, fontWeight: 700, color: statusColor[status] }}>{byStatusMap[status] || 0}</span>
                                    </div>
                                    <ProgressBar value={stats?.total ? ((byStatusMap[status] || 0) / stats.total) * 100 : 0} color={statusColor[status]} />
                                </div>
                            ))}
                        </div>
                        <div className="card">
                            <div className="section-title">🔥 Severity Breakdown</div>
                            {['critical', 'high', 'medium', 'low'].map(sev => (
                                <div key={sev} className="mb-3">
                                    <div className="flex justify-between mb-1">
                                        <span style={{ fontSize: 12, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{sev}</span>
                                        <span style={{ fontSize: 12, fontWeight: 700, color: sevColor[sev] }}>{bySevMap[sev] || 0}</span>
                                    </div>
                                    <ProgressBar value={stats?.total ? ((bySevMap[sev] || 0) / stats.total) * 100 : 0} color={sevColor[sev]} />
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}

            {tab === 'automation' && (
                <>
                    <div className="grid-2 mb-6">
                        {/* Auto-heal rate ring */}
                        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
                            <RingChart value={stats?.autoResolutionRate || 0} color="#00d4ff" size={120} />
                            <div style={{ marginTop: 16, textAlign: 'center' }}>
                                <div style={{ fontSize: 28, fontWeight: 800, color: '#00d4ff' }}>{stats?.autoResolutionRate || 0}%</div>
                                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Auto-Resolution Rate</div>
                                <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
                                    {stats?.autoResolved || 0} auto vs {stats?.manualResolved || 0} manual
                                </div>
                            </div>
                        </div>

                        {/* Attempt vs success */}
                        <div className="card">
                            <div className="section-title">🔬 Healing Statistics</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                {[
                                    { label: 'Healing Attempts', value: stats?.autoAttempted || 0, max: stats?.total || 1, color: '#00d4ff' },
                                    { label: 'Successful Heals', value: stats?.autoSucceeded || 0, max: stats?.autoAttempted || 1, color: '#00ff88' },
                                    { label: 'Failed Heals', value: stats?.failedHeal || 0, max: stats?.autoAttempted || 1, color: '#ff3366' },
                                    { label: 'Currently Healing', value: byStatusMap['auto_resolving'] || 0, max: stats?.total || 1, color: '#ffd60a' },
                                ].map(m => (
                                    <div key={m.label}>
                                        <div className="flex justify-between mb-1">
                                            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{m.label}</span>
                                            <span style={{ fontSize: 14, fontWeight: 800, color: m.color }}>{m.value}</span>
                                        </div>
                                        <ProgressBar value={(m.value / m.max) * 100} color={m.color} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Top Rules */}
                    <div className="card">
                        <div className="section-title">🏆 Most Triggered Automation Rules</div>
                        {(stats?.topRules || []).length === 0 ? (
                            <EmptyState icon="⚙️" title="No rules triggered yet" message="Create incidents to test automation rules." />
                        ) : (
                            <div className="table-container">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Rule Name</th>
                                            <th>Action</th>
                                            <th>Triggered</th>
                                            <th>Successes</th>
                                            <th>Success Rate</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(stats?.topRules || []).map((rule, i) => (
                                            <tr key={rule.name}>
                                                <td style={{ color: 'var(--text-muted)', fontWeight: 700 }}>#{i + 1}</td>
                                                <td style={{ fontWeight: 600 }}>{rule.name}</td>
                                                <td><span style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--accent-cyan)' }}>{rule.action}</span></td>
                                                <td style={{ fontWeight: 700, color: '#00d4ff' }}>{rule.trigger_count}</td>
                                                <td style={{ fontWeight: 700, color: '#00ff88' }}>{rule.success_count}</td>
                                                <td>
                                                    <div className="flex items-center gap-2">
                                                        <div style={{ width: 80 }}>
                                                            <ProgressBar value={rule.success_rate} color="#00ff88" />
                                                        </div>
                                                        <span style={{ fontSize: 12, fontWeight: 700, color: rule.success_rate >= 80 ? '#00ff88' : '#ff6b35' }}>
                                                            {rule.success_rate}%
                                                        </span>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}

            {tab === 'users' && (
                <div className="card" style={{ padding: 0 }}>
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Incidents</th>
                                    <th>Joined</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u.id}>
                                        <td>
                                            <div className="flex items-center gap-2">
                                                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg, #7c3aed, #0088ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'white', flexShrink: 0 }}>
                                                    {u.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                                </div>
                                                <span style={{ fontWeight: 600, fontSize: 13 }}>{u.name}</span>
                                            </div>
                                        </td>
                                        <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{u.email}</td>
                                        <td>
                                            <span className={`user-role-badge ${u.role}`}>{u.role}</span>
                                        </td>
                                        <td style={{ fontWeight: 700, color: '#00d4ff' }}>{u.incident_count}</td>
                                        <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'comparison' && (
                <div className="grid-2">
                    <div className="card" style={{ borderTop: '3px solid #00d4ff' }}>
                        <div style={{ textAlign: 'center', marginBottom: 20 }}>
                            <div style={{ fontSize: 48 }}>🤖</div>
                            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#00d4ff', marginBottom: 6 }}>Automated Resolution</h3>
                            <div style={{ fontSize: 40, fontWeight: 900, color: '#00d4ff' }}>{stats?.autoResolved || 0}</div>
                            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>incidents auto-resolved</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {[
                                { label: '⚡ Avg Resolution Time', value: `~5-15 min` },
                                { label: '🎯 Success Rate', value: `${stats?.autoResolutionRate || 0}%` },
                                { label: '💰 Engineering Cost', value: 'Near Zero' },
                                { label: '📈 Scalability', value: 'Unlimited' },
                            ].map(m => (
                                <div key={m.label} className="flex justify-between" style={{ padding: '8px 12px', background: 'rgba(0,212,255,0.05)', borderRadius: 8, border: '1px solid rgba(0,212,255,0.1)' }}>
                                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{m.label}</span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: '#00d4ff' }}>{m.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="card" style={{ borderTop: '3px solid #a78bfa' }}>
                        <div style={{ textAlign: 'center', marginBottom: 20 }}>
                            <div style={{ fontSize: 48 }}>👷</div>
                            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#a78bfa', marginBottom: 6 }}>Manual Resolution</h3>
                            <div style={{ fontSize: 40, fontWeight: 900, color: '#a78bfa' }}>{stats?.manualResolved || 0}</div>
                            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>incidents manually resolved</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {[
                                { label: '⏱️ Avg Resolution Time', value: `30-180 min` },
                                { label: '🎯 Success Rate', value: '~98%' },
                                { label: '💰 Engineering Cost', value: 'High' },
                                { label: '📈 Scalability', value: 'Limited by team' },
                            ].map(m => (
                                <div key={m.label} className="flex justify-between" style={{ padding: '8px 12px', background: 'rgba(124,58,237,0.05)', borderRadius: 8, border: '1px solid rgba(124,58,237,0.1)' }}>
                                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{m.label}</span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: '#a78bfa' }}>{m.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
