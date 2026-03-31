'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppLayout from '../../../components/layout/AppLayout';
import { incidentsAPI } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
    StatusBadge, SeverityBadge, AutoBadge, TimelineItem,
    Alert, Spinner, HealingBadge, EmptyState
} from '../../../components/ui/Components';

export default function IncidentDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const router = useRouter();
    const [incident, setIncident] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [actionMsg, setActionMsg] = useState('');
    const [comment, setComment] = useState('');
    const [override, setOverride] = useState({ status: '', notes: '' });
    const [showOverride, setShowOverride] = useState(false);

    const load = useCallback(async () => {
        try {
            const data = await incidentsAPI.get(id);
            setIncident(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        load();
        const autoRefresh = ['open', 'auto_resolving'];
        const interval = setInterval(() => {
            if (incident && autoRefresh.includes(incident.status)) load();
            else if (!incident) load();
        }, 4000);
        return () => clearInterval(interval);
    }, [load, incident?.status]);

    const handleOverride = async (e) => {
        e.preventDefault();
        if (!override.status) return;
        setActionLoading(true);
        try {
            await incidentsAPI.update(id, { status: override.status, resolution_notes: override.notes, assigned_engineer_id: user.id });
            setActionMsg('✅ Status updated successfully');
            setShowOverride(false);
            setOverride({ status: '', notes: '' });
            await load();
        } catch (err) {
            setActionMsg('❌ ' + err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleRetryHeal = async () => {
        setActionLoading(true);
        try {
            const data = await incidentsAPI.retryHeal(id);
            setActionMsg('🤖 ' + data.message);
            await load();
        } catch (err) {
            setActionMsg('❌ ' + err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleComment = async (e) => {
        e.preventDefault();
        if (!comment.trim()) return;
        setActionLoading(true);
        try {
            await incidentsAPI.addComment(id, comment);
            setComment('');
            await load();
        } catch (err) {
            setActionMsg('❌ ' + err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const sevColor = { critical: '#ff3366', high: '#ff6b35', medium: '#ffd60a', low: '#00ff88' };

    if (loading) return (
        <AppLayout title="Incident Details">
            <div className="loading-overlay"><Spinner size={32} /><div className="loading-text">Loading incident...</div></div>
        </AppLayout>
    );

    if (error || !incident) return (
        <AppLayout title="Incident Not Found">
            <Alert type="error">{error || 'Incident not found'}</Alert>
        </AppLayout>
    );

    const canAct = user?.role === 'engineer' || user?.role === 'admin';

    return (
        <AppLayout
            title="Incident Details"
            subtitle={`ID: ${incident.id.slice(0, 8)}...`}
            actions={
                <div className="flex gap-2">
                    {incident.status === 'failed' && canAct && (
                        <button className="btn btn-primary btn-sm" onClick={handleRetryHeal} disabled={actionLoading}>
                            🔄 Retry Auto-Heal
                        </button>
                    )}
                    {canAct && !showOverride && (
                        <button className="btn btn-ghost btn-sm" onClick={() => setShowOverride(true)}>
                            👷 Engineer Override
                        </button>
                    )}
                    <button className="btn btn-ghost btn-sm" onClick={() => router.push('/incidents')}>
                        ← Back
                    </button>
                </div>
            }
        >
            {actionMsg && (
                <Alert type={actionMsg.startsWith('✅') || actionMsg.startsWith('🤖') ? 'success' : 'error'}>
                    {actionMsg}
                    <button onClick={() => setActionMsg('')} style={{ marginLeft: 8, background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
                </Alert>
            )}

            {/* Header card */}
            <div className="card mb-6" style={{ borderLeft: `3px solid ${sevColor[incident.severity] || 'var(--accent-cyan)'}` }}>
                <div className="flex items-start justify-between mb-4">
                    <div style={{ flex: 1, marginRight: 16 }}>
                        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>{incident.title}</h2>
                        <div className="flex items-center gap-3 flex-wrap">
                            <StatusBadge status={incident.status} />
                            <SeverityBadge severity={incident.severity} />
                            {incident.resolution_type && <AutoBadge type={incident.resolution_type} />}
                            {incident.status === 'auto_resolving' && <HealingBadge />}
                        </div>
                    </div>
                </div>

                {incident.description && (
                    <div style={{ background: 'var(--bg-tertiary)', borderRadius: 10, padding: '12px 16px', marginBottom: 16, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        {incident.description}
                    </div>
                )}

                {/* Meta grid */}
                <div className="grid-4" style={{ gap: 12 }}>
                    {[
                        { label: 'Category', value: incident.category || '—' },
                        { label: 'Reporter', value: incident.created_by_name || '—' },
                        { label: 'Engineer', value: incident.engineer_name || 'Unassigned' },
                        { label: 'Created', value: new Date(incident.created_at).toLocaleString() },
                    ].map(m => (
                        <div key={m.label} style={{ background: 'var(--bg-tertiary)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{m.label}</div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{m.value}</div>
                        </div>
                    ))}
                </div>

                {/* Rule info */}
                {incident.rule_name && (
                    <div style={{ marginTop: 16, background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 10, padding: '12px 16px' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>MATCHED AUTOMATION RULE</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-cyan)' }}>⚙️ {incident.rule_name}</div>
                        {incident.rule_description && (
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{incident.rule_description}</div>
                        )}
                        {incident.auto_resolve_success && (
                            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--accent-green)', fontWeight: 600 }}>✅ Auto-resolution successful</div>
                        )}
                        {incident.status === 'failed' && (
                            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--accent-red)', fontWeight: 600 }}>❌ Auto-resolution failed — manual intervention required</div>
                        )}
                    </div>
                )}

                {incident.resolution_notes && (
                    <div style={{ marginTop: 12, background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: 10, padding: '12px 16px' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>RESOLUTION NOTES</div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{incident.resolution_notes}</div>
                    </div>
                )}
            </div>

            {/* Engineer Override Panel */}
            {showOverride && canAct && (
                <div className="card mb-6" style={{ border: '1px solid rgba(124,58,237,0.3)' }}>
                    <div className="section-title">👷 Engineer Override</div>
                    <form onSubmit={handleOverride}>
                        <div className="grid-2">
                            <div className="form-group">
                                <label className="form-label">New Status</label>
                                <select id="override-status" className="form-select" value={override.status}
                                    onChange={e => setOverride(o => ({ ...o, status: e.target.value }))} required>
                                    <option value="">Select new status...</option>
                                    <option value="open">Open</option>
                                    <option value="resolved">Resolved</option>
                                    <option value="closed">Closed</option>
                                    <option value="failed">Mark as Failed</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Resolution Notes</label>
                                <input id="override-notes" type="text" className="form-input" placeholder="Describe what was done..."
                                    value={override.notes} onChange={e => setOverride(o => ({ ...o, notes: e.target.value }))} />
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button id="btn-override-submit" type="submit" className="btn btn-primary" disabled={actionLoading}>
                                {actionLoading ? <Spinner /> : '✅ Apply Override'}
                            </button>
                            <button type="button" className="btn btn-ghost" onClick={() => setShowOverride(false)}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid-2">
                {/* Automation Timeline */}
                <div className="card">
                    <div className="section-title">⚡ Auto-Healing Timeline</div>
                    {incident.logs && incident.logs.length > 0 ? (
                        <div className="timeline">
                            {incident.logs.map(log => <TimelineItem key={log.id} log={log} />)}
                        </div>
                    ) : (
                        <EmptyState icon="⚡" title="No automation activity" message="Auto-healing logs will appear as the system processes this incident." />
                    )}
                </div>

                {/* Comments */}
                <div className="card">
                    <div className="section-title">💬 Comments & Notes</div>
                    <div style={{ marginBottom: 16, maxHeight: 300, overflowY: 'auto' }}>
                        {incident.comments && incident.comments.length > 0 ? (
                            incident.comments.map(c => (
                                <div key={c.id} style={{ marginBottom: 12, padding: '10px 14px', background: 'var(--bg-tertiary)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                                    <div className="flex items-center justify-between mb-1">
                                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-cyan)' }}>{c.user_name}</span>
                                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{new Date(c.created_at).toLocaleString()}</span>
                                    </div>
                                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{c.content}</div>
                                </div>
                            ))
                        ) : (
                            <EmptyState icon="💬" title="No comments yet" message="Add a note below." />
                        )}
                    </div>
                    <form onSubmit={handleComment}>
                        <textarea
                            id="comment-input"
                            className="form-textarea"
                            placeholder="Add a comment or update..."
                            value={comment}
                            onChange={e => setComment(e.target.value)}
                            style={{ minHeight: 70 }}
                        />
                        <button id="btn-add-comment" type="submit" className="btn btn-ghost btn-sm" disabled={actionLoading || !comment.trim()} style={{ marginTop: 8 }}>
                            💬 Add Comment
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
