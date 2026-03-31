const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

async function seed() {
    console.log('🌱 Seeding SHIMS database...');

    const meta = db.get('_meta').value();
    if (meta && meta.initialized) {
        console.log('ℹ️  Database already seeded. Run with --force to re-seed.');
        return;
    }

    // Clear existing data
    db.set('users', []).set('incidents', []).set('automation_rules', [])
        .set('automation_logs', []).set('comments', []).write();

    // ── USERS ──
    const users = [
        { id: uuidv4(), name: 'Alice Admin', email: 'admin@shims.io', password: 'admin123', role: 'admin' },
        { id: uuidv4(), name: 'Eve Engineer', email: 'engineer@shims.io', password: 'engineer123', role: 'engineer' },
        { id: uuidv4(), name: 'Bob Engineer', email: 'bob@shims.io', password: 'bob123', role: 'engineer' },
        { id: uuidv4(), name: 'Carol User', email: 'user@shims.io', password: 'user123', role: 'user' },
        { id: uuidv4(), name: 'Dave User', email: 'dave@shims.io', password: 'dave123', role: 'user' },
    ];

    for (const u of users) {
        const hash = await bcrypt.hash(u.password, 10);
        db.get('users').push({ ...u, password: hash, created_at: new Date().toISOString() }).write();
    }
    console.log('✅ Users seeded');

    // ── AUTOMATION RULES ──
    const rules = [
        { name: 'Service Restart', trigger_keyword: 'service down,service unavailable,service crash,not responding,connection refused,502,503,unresponsive,gateway', action: 'restart_service', action_description: 'Automatically restart the failed service daemon and verify health', success_rate: 88 },
        { name: 'CPU Scale-Out', trigger_keyword: 'cpu high,high cpu,cpu spike,cpu usage,overloaded,performance degraded,cpu 9', action: 'scale_resources', action_description: 'Scale compute resources horizontally and rebalance load', success_rate: 92 },
        { name: 'Cache Flush', trigger_keyword: 'cache,stale data,cache miss,cache poisoned,redis,memcached,cache hit', action: 'clear_cache', action_description: 'Flush all cache layers and pre-warm critical keys', success_rate: 95 },
        { name: 'Database Failover', trigger_keyword: 'database down,db connection,postgres,mysql,replica,failover,connection pool', action: 'failover', action_description: 'Promote database replica to primary and reroute traffic', success_rate: 78 },
        { name: 'Deployment Rollback', trigger_keyword: 'deploy error,deployment failed,bad release,regression,broken build,500 errors', action: 'rollback_deployment', action_description: 'Roll back to the last known stable deployment version', success_rate: 90 },
        { name: 'Network Reset', trigger_keyword: 'network,dns,timeout,latency,packet loss,unreachable,connectivity,eu region,latency spike', action: 'network_reset', action_description: 'Reset network connections, flush DNS caches and verify routing', success_rate: 82 },
        { name: 'Memory GC Trigger', trigger_keyword: 'memory leak,out of memory,oom,heap,jvm,garbage collection,memory heap', action: 'gc_trigger', action_description: 'Force garbage collection cycle to reclaim heap memory', success_rate: 85 },
        { name: 'Disk Cleanup', trigger_keyword: 'disk full,disk space,storage,inode,no space left,disk space critical,logging server', action: 'disk_cleanup', action_description: 'Remove old logs, rotate archives and compress stale data', success_rate: 97 },
    ];

    const ruleIds = [];
    const now = new Date();
    for (const r of rules) {
        const id = uuidv4();
        ruleIds.push(id);
        db.get('automation_rules').push({
            id, ...r, trigger_count: 0, success_count: 0, is_active: true,
            created_at: now.toISOString()
        }).write();
    }
    console.log('✅ Automation rules seeded');

    // ── HISTORICAL INCIDENTS + LOGS ──
    const adminId = users[0].id;
    const engineerId = users[1].id;
    const userId = users[3].id;
    const daveId = users[4].id;

    const historical = [
        { title: 'Production API gateway unresponsive - 503 errors', severity: 'critical', cat: 'infrastructure', status: 'resolved', resType: 'auto', ruleIdx: 0, hoursAgo: 48 },
        { title: 'CPU usage at 98% on us-east-1 worker cluster', severity: 'high', cat: 'performance', status: 'resolved', resType: 'auto', ruleIdx: 1, hoursAgo: 36 },
        { title: 'Redis cache miss rate exceeded 85%', severity: 'medium', cat: 'cache', status: 'resolved', resType: 'auto', ruleIdx: 2, hoursAgo: 24 },
        { title: 'Network latency spike on EU region', severity: 'high', cat: 'network', status: 'resolved', resType: 'auto', ruleIdx: 5, hoursAgo: 20 },
        { title: 'Deployment v2.1.3 causing 500 errors', severity: 'critical', cat: 'deployment', status: 'resolved', resType: 'auto', ruleIdx: 4, hoursAgo: 16 },
        { title: 'Memory heap leak in payment microservice', severity: 'high', cat: 'memory', status: 'resolved', resType: 'manual', ruleIdx: null, hoursAgo: 12 },
        { title: 'Database connection pool exhausted', severity: 'critical', cat: 'database', status: 'closed', resType: 'auto', ruleIdx: 3, hoursAgo: 10 },
        { title: 'Disk space critical on logging server', severity: 'high', cat: 'storage', status: 'resolved', resType: 'auto', ruleIdx: 7, hoursAgo: 8 },
        { title: 'Auth service intermittently returning 503', severity: 'high', cat: 'infrastructure', status: 'open', resType: null, ruleIdx: null, hoursAgo: 2 },
        { title: 'High CPU on analytics pipeline runner', severity: 'medium', cat: 'performance', status: 'auto_resolving', resType: null, ruleIdx: 1, hoursAgo: 0.5 },
    ];

    for (let i = 0; i < historical.length; i++) {
        const h = historical[i];
        const id = uuidv4();
        const ruleId = h.ruleIdx !== null ? ruleIds[h.ruleIdx] : null;
        const createdAt = new Date(now.getTime() - h.hoursAgo * 3600000);
        const resolvedAt = ['resolved', 'closed'].includes(h.status)
            ? new Date(createdAt.getTime() + Math.floor(Math.random() * 20 + 5) * 60000) : null;

        db.get('incidents').push({
            id,
            title: h.title,
            description: `Automated system alert: ${h.title}. Impact assessment ongoing. Priority: ${h.severity.toUpperCase()}.`,
            severity: h.severity,
            category: h.cat,
            status: h.status,
            created_by: i % 3 === 0 ? adminId : i % 3 === 1 ? userId : daveId,
            assigned_engineer_id: h.resType === 'manual' ? engineerId : null,
            assigned_rule_id: ruleId,
            resolution_type: h.resType,
            resolution_notes: h.resType === 'manual' ? 'Applied hotfix patch and restarted affected services. Root cause identified.' : null,
            auto_resolve_attempted: h.resType !== null || h.status === 'auto_resolving',
            auto_resolve_success: h.resType === 'auto',
            auto_resolve_started_at: h.ruleIdx !== null ? createdAt.toISOString() : null,
            resolved_at: resolvedAt?.toISOString() || null,
            closed_at: h.status === 'closed' ? new Date(resolvedAt.getTime() + 3600000).toISOString() : null,
            created_at: createdAt.toISOString(),
            updated_at: (resolvedAt || createdAt).toISOString(),
        }).write();

        // Add automation logs
        if (ruleId) {
            const rule = db.get('automation_rules').find({ id: ruleId }).value();
            const logBase = createdAt.getTime();
            const logEntries = [
                { status: 'started', message: `🤖 Auto-healing initiated: ${rule.action_description}`, delay: 0 },
                { status: 'started', message: '⚡ Running service health diagnostics...', delay: 800 },
                { status: 'started', message: '⚡ Applying automated remediation steps...', delay: 2000 },
            ];
            if (h.resType === 'auto') {
                logEntries.push({ status: 'success', message: `✅ Auto-healing SUCCESS: ${rule.action_description} completed.`, delay: 5000 });
                db.get('automation_rules').find({ id: ruleId }).assign({
                    trigger_count: db.get('automation_rules').find({ id: ruleId }).value().trigger_count + 1,
                    success_count: db.get('automation_rules').find({ id: ruleId }).value().success_count + 1,
                }).write();
            } else if (h.status === 'auto_resolving') {
                logEntries.push({ status: 'started', message: '⚡ Auto-resolution in progress, please wait...', delay: 4000 });
            }

            for (const entry of logEntries) {
                db.get('automation_logs').push({
                    id: uuidv4(), incident_id: id, rule_id: ruleId,
                    action: rule.action, status: entry.status, message: entry.message,
                    duration_ms: entry.status !== 'started' ? 4500 : null,
                    created_at: new Date(logBase + entry.delay).toISOString(),
                }).write();
            }
        }

        // Add manual resolution comment
        if (h.resType === 'manual') {
            db.get('comments').push({
                id: uuidv4(), incident_id: id, user_id: engineerId,
                content: 'Applied hotfix patch. Memory allocation issue in JVM identified and resolved. Deployed fix to production.',
                is_system: false, created_at: resolvedAt?.toISOString() || now.toISOString()
            }).write();
        }
    }

    db.set('_meta', { initialized: true, seeded_at: now.toISOString() }).write();
    console.log('✅ Sample incidents & logs seeded');
    console.log('\n🔐 Demo credentials:');
    console.log('  Admin:    admin@shims.io    / admin123');
    console.log('  Engineer: engineer@shims.io / engineer123');
    console.log('  User:     user@shims.io     / user123');
    console.log('\n🚀 Database ready!');
}

seed().catch(err => { console.error('Seed failed:', err); process.exit(1); });
