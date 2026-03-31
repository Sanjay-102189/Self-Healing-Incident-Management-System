'use client';
import { useState, useEffect, useCallback } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { analyticsAPI, incidentsAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import {
    StatCard, StatusBadge, SeverityBadge, AutoBadge, ProgressBar,
    RingChart, Spinner, TimelineItem, EmptyState
} from '../../components/ui/Components';
import Link from 'next/link';

export default function DashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [myIncidents, setMyIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');

    const load = useCallback(async () => {
        try {
            if (user?.role !== 'user') {
                const data = await analyticsAPI.dashboard();
                setStats(data);
            } else {
                const data = await incidentsAPI.list({ page: 1, limit: 5 });
                setMyIncidents(data.incidents || []);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => { load(); const iv = setInterval(load, 10000); return () => clearInterval(iv); }, [load]);

    const statusColor = { open: '#ff6b35', auto_resolving: '#00d4ff', resolved: '#00ff88', closed: '#475569', failed: '#ff3366' };

    if (loading) return (
        <AppLayout title="Dashboard" subtitle="System Overview">
            <div className="loading-overlay"><Spinner size={32} /><div className="loading-text">Loading dashboard...</div></div>
        </AppLayout>
    );

    // User view
    if (user?.role === 'user') {
        return (
            <AppLayout title="My Incidents" subtitle="Track your reported incidents">
                <div className="mb-6" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Link href="/incidents/new" className="btn btn-primary">➕ Report Incident</Link>
                </div>
                <div className="card">
                    <div className="section-title">📋 Recent Incidents</div>
                    {myIncidents.length === 0 ? (
                        <EmptyState icon="🎉" title="No incidents" message="You haven't reported any incidents yet." action={<Link href="/incidents/new" className="btn btn-primary">Report First Incident</Link>} />
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {myIncidents.map(inc => (
                                <Link key={inc.id} href={`/incidents/${inc.id}`} style={{ textDecoration: 'none' }}>
                                    <div className="incident-card" style={{ '--sev-color': statusColor[inc.status] || '#00d4ff' }}>
                                        <div className="flex items-center justify-between mb-2">
                                            <SeverityBadge severity={inc.severity} />
                                            <StatusBadge status={inc.status} />
                                        </div>
                                        <div style={{ fontWeight: 600, marginBottom: 4 }}>{inc.title}</div>
                                        <div className="fs-12 text-muted">{new Date(inc.created_at).toLocaleString()}</div>
                                        {inc.status === 'auto_resolving' && (
                                            <div style={{ marginTop: 8 }}>
                                                <ProgressBar value={60} />
                                                <div className="fs-12 text-cyan" style={{ marginTop: 4 }}>🤖 Auto-healing in progress...</div>
                                            </div>
                                        )}
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </AppLayout>
        );
    }

    const byStatusMap = (stats?.byStatus || []).reduce((m, s) => { m[s.status] = s.count; return m; }, {});

    return (
        <AppLayout title="Operations Dashboard" subtitle="Real-time system health & auto-healing metrics">
            {/* Live indicator */}
            <div className="flex items-center gap-2 mb-6" style={{ justifyContent: 'flex-end' }}>
                <span className="healing-pulse">
                    <span className="healing-dot"></span>
                    Self-Healing Engine Active
                </span>
                <Link href="/incidents/new" className="btn btn-primary btn-sm">➕ New Incident</Link>
            </div>

            {/* Key Metrics */}
            <div className="grid-4 mb-6">
                <StatCard icon="🚨" iconBg="rgba(255,107,53,0.15)" label="Total Incidents" value={stats?.total || 0} color="#ff6b35" />
                <StatCard icon="🤖" iconBg="rgba(0,212,255,0.12)" label="Auto-Resolved" value={stats?.autoResolved || 0} sub={`${stats?.autoResolutionRate || 0}% auto-resolution rate`} color="#00d4ff" />
                <StatCard icon="👷" iconBg="rgba(124,58,237,0.12)" label="Manual Resolved" value={stats?.manualResolved || 0} color="#a78bfa" />
                <StatCard icon="⏱️" iconBg="rgba(0,255,136,0.1)" label="Avg Resolution" value={`${stats?.avgResolutionTime || 0}m`} sub="Mean time to resolve" color="#00ff88" />
            </div>

            {/* Status + Auto-Heal Rate */}
            <div className="grid-2 mb-6">
                {/* Status breakdown */}
                <div className="card">
                    <div className="section-title">📊 Incident Status Breakdown</div>
                    {['open', 'auto_resolving', 'resolved', 'closed', 'failed'].map(status => (
                        <div key={status} className="mb-3">
                            <div className="flex items-center justify-between mb-1">
                                <StatusBadge status={status} />
                                <span style={{ fontWeight: 700, color: statusColor[status] }}>{byStatusMap[status] || 0}</span>
                            </div>
                            <ProgressBar value={stats?.total ? ((byStatusMap[status] || 0) / stats.total) * 100 : 0} color={statusColor[status]} />
                        </div>
                    ))}
                </div>

                {/* Auto-heal metrics */}
                <div className="card">
                    <div className="section-title">🤖 Auto-Healing Performance</div>
                    <div className="flex items-center gap-4 mb-4">
                        <RingChart value={stats?.autoResolutionRate || 0} color="#00d4ff" />
                        <div>
                            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>Auto-Resolution Rate</div>
                            <div style={{ fontSize: 24, fontWeight: 800, color: '#00d4ff' }}>{stats?.autoResolutionRate || 0}%</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                                {stats?.autoResolved || 0} auto vs {stats?.manualResolved || 0} manual
                            </div>
                        </div>
                    </div>
                    <div className="divider"></div>
                    <div className="grid-2" style={{ gap: 12 }}>
                        {[
                            { label: 'Healing Attempts', value: stats?.autoAttempted || 0, color: '#00d4ff', icon: '🔄' },
                            { label: 'Successes', value: stats?.autoSucceeded || 0, color: '#00ff88', icon: '✅' },
                            { label: 'Currently Healing', value: byStatusMap['auto_resolving'] || 0, color: '#00d4ff', icon: '⚡' },
                            { label: 'Failed Heals', value: stats?.failedHeal || 0, color: '#ff3366', icon: '❌' },
                        ].map(m => (
                            <div key={m.label} style={{ background: 'var(--bg-tertiary)', padding: '12px 14px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                                <div style={{ fontSize: 20, marginBottom: 4 }}>{m.icon}</div>
                                <div style={{ fontSize: 20, fontWeight: 800, color: m.color }}>{m.value}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{m.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Top Rules + Severity */}
            <div className="grid-2 mb-6">
                {/* Top Rules */}
                <div className="card">
                    <div className="section-title">⚙️ Top Automation Rules</div>
                    {(stats?.topRules || []).length === 0 ? (
                        <EmptyState icon="⚙️" title="No rules triggered yet" message="Create incidents to see automation rules in action." />
                    ) : (
                        (stats?.topRules || []).map((rule, idx) => (
                            <div key={rule.name} style={{ marginBottom: 14 }}>
                                <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-2">
                                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', width: 16 }}>#{idx + 1}</span>
                                        <span style={{ fontSize: 13, fontWeight: 600 }}>{rule.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span style={{ fontSize: 11, color: 'var(--accent-green)' }}>{rule.success_rate}%</span>
                                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>×{rule.trigger_count}</span>
                                    </div>
                                </div>
                                <ProgressBar value={rule.success_rate} color="#00d4ff" />
                            </div>
                        ))
                    )}
                </div>

                {/* Severity breakdown */}
                <div className="card">
                    <div className="section-title">🔥 Severity Distribution</div>
                    {['critical', 'high', 'medium', 'low'].map(sev => {
                        const sevMap = (stats?.bySeverity || []).reduce((m, s) => { m[s.severity] = s.count; return m; }, {});
                        const sevColor = { critical: '#ff3366', high: '#ff6b35', medium: '#ffd60a', low: '#00ff88' };
                        return (
                            <div key={sev} className="mb-3">
                                <div className="flex items-center justify-between mb-1">
                                    <SeverityBadge severity={sev} />
                                    <span style={{ fontWeight: 700, color: sevColor[sev] }}>{sevMap[sev] || 0}</span>
                                </div>
                                <ProgressBar value={stats?.total ? ((sevMap[sev] || 0) / stats.total) * 100 : 0} color={sevColor[sev]} />
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Recent incidents + Automation feed */}
            <div className="grid-2">
                {/* Recent incidents */}
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <div className="section-title" style={{ marginBottom: 0 }}>🕐 Recent Incidents</div>
                        <Link href="/incidents" className="btn btn-ghost btn-sm">View All →</Link>
                    </div>
                    {(stats?.recentIncidents || []).map(inc => (
                        <Link key={inc.id} href={`/incidents/${inc.id}`} style={{ textDecoration: 'none' }}>
                            <div style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer' }}>
                                <div className="flex items-center justify-between mb-1">
                                    <SeverityBadge severity={inc.severity} />
                                    <StatusBadge status={inc.status} />
                                </div>
                                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }} className="truncate">{inc.title}</div>
                                <div className="flex items-center justify-between">
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{inc.created_by_name}</span>
                                    {inc.resolution_type && <AutoBadge type={inc.resolution_type} />}
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>

                {/* Automation feed */}
                <div className="card">
                    <div className="flex items-center justify-between mb-4">
                        <div className="section-title" style={{ marginBottom: 0 }}>⚡ Live Automation Feed</div>
                        <Link href="/automation" className="btn btn-ghost btn-sm">Full Logs →</Link>
                    </div>
                    <div className="timeline">
                        {(stats?.recentLogs || []).slice(0, 6).map(log => (
                            <TimelineItem key={log.id} log={log} />
                        ))}
                        {(!stats?.recentLogs || stats.recentLogs.length === 0) && (
                            <EmptyState icon="⚡" title="No automation activity" message="Automation logs will appear as incidents are processed." />
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
