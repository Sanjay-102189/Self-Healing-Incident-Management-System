'use client';

const STATUS_MAP = {
    open: { label: 'Open', icon: '🔴', cls: 'open' },
    auto_resolving: { label: 'Auto-Resolving', icon: '🔄', cls: 'auto_resolving' },
    resolved: { label: 'Resolved', icon: '✅', cls: 'resolved' },
    closed: { label: 'Closed', icon: '🔒', cls: 'closed' },
    failed: { label: 'Heal Failed', icon: '❌', cls: 'failed' },
};

const SEV_MAP = {
    critical: { cls: 'critical', color: '#ff3366' },
    high: { cls: 'high', color: '#ff6b35' },
    medium: { cls: 'medium', color: '#ffd60a' },
    low: { cls: 'low', color: '#00ff88' },
};

export function StatusBadge({ status }) {
    const s = STATUS_MAP[status] || { label: status, icon: '•', cls: status };
    return (
        <span className={`status-badge ${s.cls}`}>
            <span className={`status-dot ${s.cls}`}></span>
            {s.icon} {s.label}
        </span>
    );
}

export function SeverityBadge({ severity }) {
    const s = SEV_MAP[severity] || { cls: severity };
    return <span className={`severity-badge ${s.cls}`}>{severity}</span>;
}

export function AutoBadge({ type }) {
    if (!type) return null;
    return (
        <span className={`auto-badge ${type}`}>
            {type === 'auto' ? '🤖 Auto' : '👷 Manual'}
        </span>
    );
}

export function HealingBadge() {
    return (
        <span className="healing-pulse">
            <span className="healing-dot"></span>
            Self-Healing Active
        </span>
    );
}

export function Spinner({ size = 18 }) {
    return <div className="spinner" style={{ width: size, height: size }}></div>;
}

export function Alert({ type = 'info', children }) {
    const icons = { error: '⚠️', success: '✅', info: 'ℹ️', warning: '⚡' };
    return (
        <div className={`alert alert-${type}`}>
            <span>{icons[type]}</span>
            <span>{children}</span>
        </div>
    );
}

export function EmptyState({ icon = '📭', title, message, action }) {
    return (
        <div className="empty-state">
            <div className="empty-state-icon">{icon}</div>
            <h3>{title}</h3>
            {message && <p>{message}</p>}
            {action && <div style={{ marginTop: 16 }}>{action}</div>}
        </div>
    );
}

export function StatCard({ icon, iconBg, label, value, sub, color }) {
    return (
        <div className="stat-card" style={{ '--stat-color': color }}>
            <div className="stat-icon" style={{ background: iconBg }}>{icon}</div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
            {sub && <div className="stat-change">{sub}</div>}
        </div>
    );
}

export function ProgressBar({ value, color }) {
    return (
        <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${Math.min(100, value)}%`, background: color || 'linear-gradient(90deg, #00d4ff, #0088ff)' }}></div>
        </div>
    );
}

export function TimelineItem({ log }) {
    const statusClass = log.status === 'success' ? 'success'
        : log.status === 'failure' ? 'failure'
            : log.action === 'engineer_override' ? 'override'
                : 'started';

    const timeStr = new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    return (
        <div className="timeline-item">
            <div className={`timeline-dot ${statusClass}`}></div>
            <div className="timeline-content">
                <div className="timeline-msg">{log.message}</div>
                <div className="timeline-meta">
                    {log.action && <span className="mono">[{log.action}]</span>}
                    {' '}• {timeStr}
                    {log.duration_ms && ` • ${(log.duration_ms / 1000).toFixed(1)}s`}
                    {log.rule_name && ` • Rule: ${log.rule_name}`}
                </div>
            </div>
        </div>
    );
}

export function RingChart({ value, max = 100, color = '#00d4ff', size = 80 }) {
    const r = 30;
    const circ = 2 * Math.PI * r;
    const pct = Math.min(100, (value / max) * 100);
    const dash = (pct / 100) * circ;

    return (
        <div className="ring-chart" style={{ width: size, height: size }}>
            <svg className="ring-svg" width={size} height={size} viewBox="0 0 80 80">
                <circle className="ring-track" cx="40" cy="40" r={r} />
                <circle
                    className="ring-fill"
                    cx="40" cy="40" r={r}
                    stroke={color}
                    strokeDasharray={`${dash} ${circ}`}
                />
            </svg>
            <div className="ring-label">
                <span style={{ fontSize: 16, fontWeight: 800, color }}>{Math.round(pct)}%</span>
            </div>
        </div>
    );
}
