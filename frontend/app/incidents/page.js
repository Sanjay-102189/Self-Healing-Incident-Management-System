'use client';
import { useState, useEffect, useCallback } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { incidentsAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge, SeverityBadge, AutoBadge, EmptyState, Spinner } from '../../components/ui/Components';
import Link from 'next/link';

const STATUSES = ['', 'open', 'auto_resolving', 'resolved', 'closed', 'failed'];
const SEVERITIES = ['', 'critical', 'high', 'medium', 'low'];

export default function IncidentsPage() {
    const { user } = useAuth();
    const [incidents, setIncidents] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: '', severity: '', page: 1 });
    const [search, setSearch] = useState('');
    const [viewMode, setViewMode] = useState('all');

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await incidentsAPI.list({ status: filters.status, severity: filters.severity, page: filters.page, limit: 15 });
            setIncidents(data.incidents || []);
            setTotal(data.total || 0);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { load(); const iv = setInterval(load, 8000); return () => clearInterval(iv); }, [load]);

    const filtered = search
        ? incidents.filter(i => i.title.toLowerCase().includes(search.toLowerCase()) || i.category?.toLowerCase().includes(search.toLowerCase()))
        : incidents;

    const displayed = filtered.filter(inc => {
        const isSelfHealed = inc.resolution_type === 'auto' && inc.status === 'resolved';
        const isEngineerRequired = inc.resolution_type === 'manual' || ['open', 'failed'].includes(inc.status);
        if (viewMode === 'self_healed') return isSelfHealed;
        if (viewMode === 'engineer_action') return isEngineerRequired;
        return true;
    });

    return (
        <AppLayout
            title="Incident Management"
            subtitle={`${total} total incidents`}
            actions={<Link href="/incidents/new" className="btn btn-primary">➕ Report Incident</Link>}
        >
            {/* Filters */}
            <div className="search-bar">
                <div className="search-input-wrap">
                    <span className="search-icon">🔍</span>
                    <input
                        id="incident-search"
                        className="form-input"
                        placeholder="Search incidents..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <select
                    id="filter-status"
                    className="form-select"
                    style={{ width: 160 }}
                    value={filters.status}
                    onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}
                >
                    <option value="">All Statuses</option>
                    {STATUSES.filter(Boolean).map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
                <select
                    id="filter-severity"
                    className="form-select"
                    style={{ width: 140 }}
                    value={filters.severity}
                    onChange={e => setFilters(f => ({ ...f, severity: e.target.value, page: 1 }))}
                >
                    <option value="">All Severities</option>
                    {SEVERITIES.filter(Boolean).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button className="btn btn-ghost btn-sm" onClick={load}>🔄 Refresh</button>
            </div>

            {/* View Mode Toggle */}
            <div className="tabs mb-4" style={{ display: 'flex', gap: 8 }}>
                <button className={`tab-btn ${viewMode === 'all' ? 'active' : ''}`} onClick={() => setViewMode('all')} style={{ margin: 0 }}>
                    📋 All Incidents
                </button>
                <button className={`tab-btn ${viewMode === 'self_healed' ? 'active' : ''}`} onClick={() => setViewMode('self_healed')} style={{ margin: 0 }}>
                    🧠 Self-Healed by System
                </button>
                <button className={`tab-btn ${viewMode === 'engineer_action' ? 'active' : ''}`} onClick={() => setViewMode('engineer_action')} style={{ margin: 0 }}>
                    🧑‍💻 Requires Engineer Attention
                </button>
            </div>

            {/* Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {loading && incidents.length === 0 ? (
                    <div className="loading-overlay"><Spinner /><div className="loading-text">Loading incidents...</div></div>
                ) : displayed.length === 0 ? (
                    <EmptyState icon="🔍" title="No incidents found" message={`No incidents match the selected view.`} />
                ) : (
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Incident</th>
                                    <th>Severity</th>
                                    <th>Status</th>
                                    <th>Resolution</th>
                                    <th>Rule Matched</th>
                                    <th>Reporter</th>
                                    <th>Created</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {displayed.map(inc => {
                                    const isSelfHealed = inc.resolution_type === 'auto' && inc.status === 'resolved';
                                    const isEngineerRequired = inc.resolution_type === 'manual' || ['open', 'failed'].includes(inc.status);

                                    const rowStyle = isEngineerRequired
                                        ? { background: 'rgba(255, 107, 53, 0.08)', borderLeft: '4px solid #ff3366' }
                                        : isSelfHealed ? { opacity: 0.9, background: 'rgba(0, 255, 136, 0.03)', borderLeft: '4px solid #00ff88' } : {};

                                    return (
                                        <tr key={inc.id} onClick={() => window.location.href = `/incidents/${inc.id}`} style={rowStyle}>
                                            <td>
                                                <div style={{ fontWeight: 600, fontSize: 13, maxWidth: 320 }} className="truncate">{inc.title}</div>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{inc.category}</div>
                                                {isEngineerRequired && (
                                                    <div style={{ fontSize: 10, color: '#ff3366', marginTop: 6, fontWeight: 700 }}>
                                                        ⚠️ Manual intervention required – automation not applicable or unsuccessful.
                                                    </div>
                                                )}
                                                {isSelfHealed && (
                                                    <div style={{ fontSize: 10, color: '#00ff88', marginTop: 6, fontWeight: 700 }}>
                                                        🔒 Read-only · Automation Logs Available
                                                    </div>
                                                )}
                                            </td>
                                            <td>
                                                {isEngineerRequired ? (
                                                    <div style={{ border: '1px solid rgba(255,51,102,0.4)', padding: '2px 6px', borderRadius: 4, display: 'inline-block', background: 'rgba(255,51,102,0.1)' }}>
                                                        <SeverityBadge severity={inc.severity} />
                                                        <span style={{ fontSize: 9, color: '#ff3366', marginLeft: 6, textTransform: 'uppercase', fontWeight: 800 }}>Priority</span>
                                                    </div>
                                                ) : (
                                                    <SeverityBadge severity={inc.severity} />
                                                )}
                                            </td>
                                            <td>
                                                <StatusBadge status={inc.status} />
                                                {inc.status === 'auto_resolving' && (
                                                    <div style={{ fontSize: 10, color: 'var(--accent-cyan)', marginTop: 4, animation: 'blink 1s infinite' }}>
                                                        🤖 Healing...
                                                    </div>
                                                )}
                                            </td>
                                            <td><AutoBadge type={inc.resolution_type} /></td>
                                            <td>
                                                {inc.rule_name ? (
                                                    <span style={{ fontSize: 11, color: 'var(--accent-cyan)', fontFamily: 'monospace' }}>
                                                        🤖 {inc.rule_name}
                                                    </span>
                                                ) : <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>—</span>}
                                            </td>
                                            <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{inc.created_by_name}</td>
                                            <td style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                                {new Date(inc.created_at).toLocaleDateString()}<br />
                                                {new Date(inc.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </td>
                                            <td>
                                                <Link href={`/incidents/${inc.id}`} className="btn btn-ghost btn-sm" onClick={e => e.stopPropagation()}>
                                                    {isSelfHealed ? 'View Logs →' : (isEngineerRequired ? 'Action Needed ⇲' : 'View →')}
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Pagination */}
            {total > 15 && (
                <div className="flex items-center justify-between mt-4">
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        Page {filters.page} of {Math.ceil(total / 15)} ({total} incidents)
                    </span>
                    <div className="flex gap-2">
                        <button className="btn btn-ghost btn-sm" onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
                            disabled={filters.page === 1}>← Prev</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
                            disabled={filters.page >= Math.ceil(total / 15)}>Next →</button>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
