'use client';
import { useState, useEffect, useCallback } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { analyticsAPI } from '../../lib/api';
import { TimelineItem, Spinner, EmptyState } from '../../components/ui/Components';

const STATUS_FILTER = ['', 'started', 'success', 'failure'];
const STATUS_COLORS = { started: '#00d4ff', success: '#00ff88', failure: '#ff3366', skipped: '#475569' };

export default function AutomationPage() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('');
    const [page, setPage] = useState(1);

    const load = useCallback(async () => {
        try {
            const data = await analyticsAPI.logs({ status: filter, page, limit: 30 });
            setLogs(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [filter, page]);

    useEffect(() => { load(); const iv = setInterval(load, 5000); return () => clearInterval(iv); }, [load]);

    const grouped = logs.reduce((acc, log) => {
        const key = log.incident_title || log.incident_id;
        if (!acc[key]) acc[key] = { title: key, id: log.incident_id, logs: [] };
        acc[key].logs.push(log);
        return acc;
    }, {});

    // Stats from current logs
    const total = logs.length;
    const success = logs.filter(l => l.status === 'success').length;
    const failed = logs.filter(l => l.status === 'failure').length;
    const active = logs.filter(l => l.status === 'started').length;

    return (
        <AppLayout title="Automation Logs" subtitle="Real-time self-healing event stream">
            {/* Mini stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
                {[
                    { label: 'Total Events', value: total, color: '#00d4ff', icon: '📡' },
                    { label: 'Successful Heals', value: success, color: '#00ff88', icon: '✅' },
                    { label: 'Failed Heals', value: failed, color: '#ff3366', icon: '❌' },
                    { label: 'Active Steps', value: active, color: '#ffd60a', icon: '⚡' },
                ].map(s => (
                    <div key={s.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: '14px 16px', borderTop: `2px solid ${s.color}` }}>
                        <div style={{ fontSize: 20, marginBottom: 6 }}>{s.icon}</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: s.color }}>{s.value}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="flex items-center gap-3 mb-4">
                <div className="tabs" style={{ flex: 1, marginBottom: 0 }}>
                    {STATUS_FILTER.map(s => (
                        <button key={s} className={`tab-btn ${filter === s ? 'active' : ''}`}
                            onClick={() => { setFilter(s); setPage(1); }}>
                            {s === '' ? 'All Events' : s.charAt(0).toUpperCase() + s.slice(1)}
                        </button>
                    ))}
                </div>
                <button className="btn btn-ghost btn-sm" onClick={load}>🔄 Refresh</button>
            </div>

            {loading ? (
                <div className="loading-overlay"><Spinner size={28} /><div className="loading-text">Loading logs...</div></div>
            ) : logs.length === 0 ? (
                <EmptyState icon="📭" title="No automation logs" message="Logs will appear as incidents trigger automation rules." />
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {Object.values(grouped).map(group => (
                        <div key={group.id} className="card">
                            <div className="flex items-center justify-between mb-3">
                                <div>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{group.title}</div>
                                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: 2 }}>
                                        ID: {group.id?.slice(0, 16)}...
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {group.logs.some(l => l.status === 'success') && (
                                        <span style={{ fontSize: 11, background: 'rgba(0,255,136,0.1)', color: '#00ff88', padding: '3px 8px', borderRadius: 10, border: '1px solid rgba(0,255,136,0.2)' }}>
                                            ✅ Healed
                                        </span>
                                    )}
                                    {group.logs.some(l => l.status === 'failure') && (
                                        <span style={{ fontSize: 11, background: 'rgba(255,51,102,0.1)', color: '#ff3366', padding: '3px 8px', borderRadius: 10, border: '1px solid rgba(255,51,102,0.2)' }}>
                                            ❌ Failed
                                        </span>
                                    )}
                                    {group.logs.every(l => l.status === 'started') && (
                                        <span style={{ fontSize: 11, background: 'rgba(0,212,255,0.08)', color: '#00d4ff', padding: '3px 8px', borderRadius: 10, border: '1px solid rgba(0,212,255,0.2)', animation: 'pulse-border 1.5s infinite' }}>
                                            ⚡ In Progress
                                        </span>
                                    )}
                                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{group.logs.length} events</span>
                                    <a href={`/incidents/${group.id}`} className="btn btn-ghost btn-sm" style={{ fontSize: 11 }}>View →</a>
                                </div>
                            </div>
                            <div className="timeline">
                                {group.logs.map(log => <TimelineItem key={log.id} log={log} />)}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Auto-refreshing every 5 seconds</span>
                <div className="flex gap-2">
                    <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
                    <span style={{ padding: '6px 14px', fontSize: 13, color: 'var(--text-muted)' }}>Page {page}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={logs.length < 30}>Next →</button>
                </div>
            </div>
        </AppLayout>
    );
}
