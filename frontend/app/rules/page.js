'use client';
import { useState, useEffect, useCallback } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { rulesAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Alert, Spinner, ProgressBar, EmptyState } from '../../components/ui/Components';

const ACTION_LABELS = {
    restart_service: '🔄 Restart Service',
    scale_resources: '📈 Scale Resources',
    clear_cache: '🧹 Clear Cache',
    failover: '🔀 Database Failover',
    rollback_deployment: '⏪ Rollback Deployment',
    network_reset: '🌐 Network Reset',
    gc_trigger: '♻️ GC Trigger',
    disk_cleanup: '🗂️ Disk Cleanup',
};

const ACTION_OPTIONS = Object.keys(ACTION_LABELS);

export default function RulesPage() {
    const { user } = useAuth();
    const [rules, setRules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editRule, setEditRule] = useState(null);
    const [form, setForm] = useState({ name: '', trigger_keyword: '', action: 'restart_service', action_description: '', success_rate: 90 });
    const [formLoading, setFormLoading] = useState(false);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState('');

    const load = useCallback(async () => {
        try {
            const data = await rulesAPI.list();
            setRules(data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    const openCreate = () => {
        setEditRule(null);
        setForm({ name: '', trigger_keyword: '', action: 'restart_service', action_description: '', success_rate: 90 });
        setShowForm(true);
    };

    const openEdit = (rule) => {
        setEditRule(rule);
        setForm({ name: rule.name, trigger_keyword: rule.trigger_keyword, action: rule.action, action_description: rule.action_description, success_rate: rule.success_rate });
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormLoading(true);
        setError('');
        try {
            if (editRule) {
                await rulesAPI.update(editRule.id, form);
                setMsg('✅ Rule updated');
            } else {
                await rulesAPI.create(form);
                setMsg('✅ Rule created');
            }
            setShowForm(false);
            await load();
        } catch (err) {
            setError(err.message);
        } finally {
            setFormLoading(false);
        }
    };

    const handleToggle = async (rule) => {
        try {
            await rulesAPI.update(rule.id, { is_active: !rule.is_active });
            await load();
        } catch (err) { setMsg('❌ ' + err.message); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this rule?')) return;
        try {
            await rulesAPI.delete(id);
            setMsg('✅ Rule deleted');
            await load();
        } catch (err) { setMsg('❌ ' + err.message); }
    };

    const isAdmin = user?.role === 'admin';

    return (
        <AppLayout
            title="Healing Rules"
            subtitle={`${rules.length} automation rules configured`}
            actions={isAdmin && <button id="btn-new-rule" className="btn btn-primary btn-sm" onClick={openCreate}>➕ New Rule</button>}
        >
            {msg && <Alert type={msg.startsWith('✅') ? 'success' : 'error'}>{msg}<button onClick={() => setMsg('')} style={{ marginLeft: 8, background: 'none', border: 'none', cursor: 'pointer' }}>×</button></Alert>}

            {/* Create/Edit Form */}
            {showForm && isAdmin && (
                <div className="card mb-6" style={{ border: '1px solid var(--border-medium)' }}>
                    <div className="section-title">{editRule ? '✏️ Edit Rule' : '➕ New Automation Rule'}</div>
                    {error && <Alert type="error">{error}</Alert>}
                    <form onSubmit={handleSubmit}>
                        <div className="grid-2">
                            <div className="form-group">
                                <label className="form-label">Rule Name *</label>
                                <input id="rule-name" className="form-input" placeholder="e.g. Service Restart" value={form.name}
                                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Action *</label>
                                <select id="rule-action" className="form-select" value={form.action}
                                    onChange={e => setForm(f => ({ ...f, action: e.target.value }))}>
                                    {ACTION_OPTIONS.map(a => <option key={a} value={a}>{ACTION_LABELS[a]}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Trigger Keywords (comma-separated) *</label>
                            <input id="rule-keywords" className="form-input" placeholder="service down, 503, gateway error"
                                value={form.trigger_keyword} onChange={e => setForm(f => ({ ...f, trigger_keyword: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Action Description *</label>
                            <input id="rule-description" className="form-input" placeholder="Describe what this rule does..."
                                value={form.action_description} onChange={e => setForm(f => ({ ...f, action_description: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Expected Success Rate: {form.success_rate}%</label>
                            <input id="rule-success-rate" type="range" min="10" max="100" value={form.success_rate}
                                onChange={e => setForm(f => ({ ...f, success_rate: parseInt(e.target.value) }))}
                                style={{ width: '100%', accentColor: 'var(--accent-cyan)' }} />
                        </div>
                        <div className="flex gap-2">
                            <button id="btn-save-rule" type="submit" className="btn btn-primary" disabled={formLoading}>
                                {formLoading ? <Spinner /> : (editRule ? '💾 Save Changes' : '➕ Create Rule')}
                            </button>
                            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            {/* Rules */}
            {loading ? (
                <div className="loading-overlay"><Spinner size={28} /></div>
            ) : rules.length === 0 ? (
                <EmptyState icon="⚙️" title="No automation rules" message="Create rules to enable self-healing." action={isAdmin && <button className="btn btn-primary" onClick={openCreate}>Create First Rule</button>} />
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {rules.map(rule => (
                        <div key={rule.id} className="card" style={{ opacity: rule.is_active ? 1 : 0.5, border: rule.is_active ? '1px solid var(--border-subtle)' : '1px solid var(--border-subtle)' }}>
                            <div className="flex items-start justify-between mb-3">
                                <div style={{ flex: 1 }}>
                                    <div className="flex items-center gap-3 mb-1">
                                        <span style={{ fontSize: 15, fontWeight: 700 }}>{rule.name}</span>
                                        <span style={{ fontSize: 11, background: 'rgba(0,212,255,0.1)', color: 'var(--accent-cyan)', padding: '2px 8px', borderRadius: 10, border: '1px solid rgba(0,212,255,0.2)' }}>
                                            {ACTION_LABELS[rule.action] || rule.action}
                                        </span>
                                        {rule.is_active
                                            ? <span style={{ fontSize: 10, background: 'rgba(0,255,136,0.1)', color: '#00ff88', padding: '2px 7px', borderRadius: 10, border: '1px solid rgba(0,255,136,0.2)' }}>● Active</span>
                                            : <span style={{ fontSize: 10, background: 'rgba(71,85,105,0.2)', color: 'var(--text-muted)', padding: '2px 7px', borderRadius: 10 }}>Disabled</span>
                                        }
                                    </div>
                                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>{rule.action_description}</div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                        Keywords: {rule.trigger_keyword}
                                    </div>
                                </div>
                                {isAdmin && (
                                    <div className="flex gap-2" style={{ marginLeft: 16 }}>
                                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(rule)}>✏️</button>
                                        <button className="btn btn-ghost btn-sm" onClick={() => handleToggle(rule)}>
                                            {rule.is_active ? '⏸️' : '▶️'}
                                        </button>
                                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(rule.id)}>🗑️</button>
                                    </div>
                                )}
                            </div>
                            <div className="grid-4" style={{ gap: 12 }}>
                                {[
                                    { label: 'Triggered', value: rule.trigger_count || 0, color: '#00d4ff' },
                                    { label: 'Successes', value: rule.success_count || 0, color: '#00ff88' },
                                    { label: 'Expected Rate', value: `${rule.success_rate}%`, color: '#ffd60a' },
                                    { label: 'Actual Rate', value: `${rule.actual_success_rate || 0}%`, color: rule.actual_success_rate >= 80 ? '#00ff88' : '#ff6b35' },
                                ].map(m => (
                                    <div key={m.label} style={{ textAlign: 'center', background: 'var(--bg-tertiary)', padding: '10px 8px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                                        <div style={{ fontSize: 18, fontWeight: 800, color: m.color }}>{m.value}</div>
                                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{m.label}</div>
                                    </div>
                                ))}
                            </div>
                            {rule.trigger_count > 0 && (
                                <div style={{ marginTop: 12 }}>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                                        Actual success rate ({rule.actual_success_rate || 0}%)
                                    </div>
                                    <ProgressBar value={rule.actual_success_rate || 0} color="#00ff88" />
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
