'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '../../../components/layout/AppLayout';
import { incidentsAPI } from '../../../lib/api';
import { Alert, Spinner, HealingBadge } from '../../../components/ui/Components';

const CATEGORIES = ['infrastructure', 'performance', 'database', 'network', 'deployment', 'cache', 'memory', 'storage', 'security', 'general'];

export default function NewIncidentPage() {
    const router = useRouter();
    const [form, setForm] = useState({ title: '', description: '', severity: 'medium', category: 'general' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const data = await incidentsAPI.create(form);
            setResult(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const EXAMPLE_TITLES = [
        'Production service down - 503 gateway errors',
        'CPU usage spike at 96% on web-server-01',
        'Redis cache miss rate critical (>80%)',
        'Database connection pool exhausted',
        'Deployment v3.2.1 causing 500 errors on checkout',
        'Network latency spike - 800ms p95 EU region',
        'Memory heap leak in auth microservice',
        'Disk space critical on /var/log partition',
    ];

    if (result) {
        return (
            <AppLayout title="Incident Created" subtitle="Auto-healing assessment complete">
                <div className="card" style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
                    {result.healing_triggered ? (
                        <>
                            <div style={{ fontSize: 56, marginBottom: 16 }}>🤖</div>
                            <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-cyan)', marginBottom: 8 }}>
                                Auto-Healing Triggered!
                            </h2>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
                                SHIMS detected a matching automation rule and is now attempting to resolve this incident automatically.
                            </p>
                            <div style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 10, padding: '14px 18px', marginBottom: 20, textAlign: 'left' }}>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>MATCHED RULE</div>
                                <div style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>⚙️ {result.rule_matched}</div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>{result.message}</div>
                            </div>
                            <HealingBadge />
                        </>
                    ) : (
                        <>
                            <div style={{ fontSize: 56, marginBottom: 16 }}>📋</div>
                            <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
                                Incident Reported
                            </h2>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
                                No automation rule matched this incident. An engineer will be assigned to resolve it manually.
                            </p>
                        </>
                    )}
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 20 }}>
                        <button className="btn btn-primary" onClick={() => router.push(`/incidents/${result.id}`)}>
                            View Incident →
                        </button>
                        <button className="btn btn-ghost" onClick={() => { setResult(null); setForm({ title: '', description: '', severity: 'medium', category: 'general' }); }}>
                            Report Another
                        </button>
                    </div>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout title="Report Incident" subtitle="SHIMS will automatically attempt to resolve known issues">
            <div className="grid-2" style={{ alignItems: 'start' }}>
                {/* Form */}
                <div className="card">
                    <div className="section-title">🚨 Incident Details</div>
                    {error && <Alert type="error">{error}</Alert>}
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Incident Title *</label>
                            <input
                                id="inc-title"
                                type="text"
                                className="form-input"
                                placeholder="e.g. Production service down - 503 errors"
                                value={form.title}
                                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Description</label>
                            <textarea
                                id="inc-description"
                                className="form-textarea"
                                placeholder="Describe the issue, impact, and any observations..."
                                value={form.description}
                                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                            />
                        </div>
                        <div className="grid-2">
                            <div className="form-group">
                                <label className="form-label">Severity</label>
                                <select id="inc-severity" className="form-select" value={form.severity}
                                    onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
                                    <option value="critical">🔴 Critical</option>
                                    <option value="high">🟠 High</option>
                                    <option value="medium">🟡 Medium</option>
                                    <option value="low">🟢 Low</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Category</label>
                                <select id="inc-category" className="form-select" value={form.category}
                                    onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                        </div>
                        <button id="btn-create-incident" type="submit" className="btn btn-primary w-full btn-lg" disabled={loading}>
                            {loading ? <><Spinner />&nbsp; Analyzing & Creating...</> : '🚀 Submit Incident'}
                        </button>
                    </form>
                </div>

                {/* Examples */}
                <div className="card">
                    <div className="section-title">💡 Example Triggers</div>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
                        Click any example to quickly test the auto-healing engine:
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {EXAMPLE_TITLES.map((t, i) => (
                            <button key={i} className="btn btn-ghost btn-sm"
                                style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                                onClick={() => setForm(f => ({ ...f, title: t }))}>
                                <span>⚡</span> <span className="truncate">{t}</span>
                            </button>
                        ))}
                    </div>
                    <div className="divider"></div>
                    <div style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.15)', borderRadius: 10, padding: '12px 14px' }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: 6 }}>🤖 How Auto-Healing Works</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                            When you submit an incident, SHIMS scans the title and description for keywords matching registered automation rules.
                            If a match is found, the self-healing engine begins automated remediation immediately.
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
