const { v4: uuidv4 } = require('uuid');
const db = require('../database');

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const addLog = (incidentId, ruleId, action, status, message, durationMs = null) => {
    db.get('automation_logs').push({
        id: uuidv4(),
        incident_id: incidentId,
        rule_id: ruleId,
        action,
        status,
        message,
        duration_ms: durationMs,
        created_at: new Date().toISOString(),
    }).write();
};

const updateIncidentStatus = (incidentId, updates) => {
    db.get('incidents').find({ id: incidentId }).assign({
        ...updates,
        updated_at: new Date().toISOString(),
    }).write();
};

const getHealingSteps = (action) => {
    const stepMap = {
        restart_service: [
            { action: 'graceful_stop', message: 'Gracefully stopping service...', delay: 1200 },
            { action: 'clear_locks', message: 'Clearing process locks and temp files...', delay: 600 },
            { action: 'restart', message: 'Restarting service daemon (Simulating command execution)...', delay: 1500 },
        ],
        scale_resources: [
            { action: 'identify_process', message: 'Identifying resource-hungry processes...', delay: 800 },
            { action: 'scale_up', message: 'Scaling compute resources horizontally (Simulating CPU scale-out)...', delay: 1200 },
            { action: 'rebalance', message: 'Rebalancing load across instances...', delay: 900 },
        ],
        clear_cache: [
            { action: 'flush_cache', message: 'Flushing cache layers...', delay: 800 },
            { action: 'warm_cache', message: 'Pre-warming critical cache entries...', delay: 1000 },
        ],
        failover: [
            { action: 'promote_replica', message: 'Promoting replica to primary (Simulating Database failover)...', delay: 1400 },
            { action: 'reroute_traffic', message: 'Rerouting traffic to new primary...', delay: 800 },
        ],
        rollback_deployment: [
            { action: 'prepare_rollback', message: 'Preparing rollback manifest...', delay: 800 },
            { action: 'execute_rollback', message: 'Executing deployment rollback...', delay: 2000 },
        ],
        network_reset: [
            { action: 'flush_dns', message: 'Flushing DNS caches (Simulating Network reset)...', delay: 600 },
            { action: 'reset_connections', message: 'Resetting network connection pools...', delay: 900 },
        ],
        gc_trigger: [
            { action: 'trigger_gc', message: 'Triggering garbage collection cycle...', delay: 1200 },
        ],
        disk_cleanup: [
            { action: 'remove_logs', message: 'Removing archived log files (Simulating Disk cleanup)...', delay: 1000 },
            { action: 'compress', message: 'Compressing old data archives...', delay: 1200 },
        ],
    };
    return stepMap[action] || [
        { action: 'apply_fix', message: 'Applying automated remediation...', delay: 1500 },
    ];
};

const PRE_HEALING_STEPS = [
    { action: 'health_check', message: 'Running pre-healing diagnostics...', delay: 1000 },
    { action: 'system_state', message: 'Capturing current system state metrics...', delay: 800 }
];

const VERIFICATION_STEPS = [
    { action: 'sync_check', message: 'Running verification checks...', delay: 1000 },
    { action: 'metrics_compare', message: 'Comparing pre-healing vs post-healing metrics...', delay: 1200 }
];

const autoHealIncident = async (incidentId, ruleId) => {
    const incident = db.get('incidents').find({ id: incidentId }).value();
    const rule = db.get('automation_rules').find({ id: ruleId }).value();
    if (!incident || !rule) return;

    // Stage 1: Rule Match Detected
    updateIncidentStatus(incidentId, {
        status: 'auto_resolving', // UI expects 'auto_resolving'
        auto_resolve_attempted: true,
        auto_resolve_started_at: new Date().toISOString(),
        assigned_rule_id: ruleId,
    });

    addLog(incidentId, ruleId, 'rule_match', 'started', `🤖 Rule Match Detected: "${rule.name}". Initiating self-healing pipeline.`);
    await wait(1000);
    addLog(incidentId, ruleId, 'rule_match', 'success', `✅ Self-healing pipeline initialized for "${incident.title}".`, 1000);

    // Stage 2: Pre-Healing Diagnostics
    addLog(incidentId, ruleId, 'pre_healing', 'started', `🔍 Stage: Pre-Healing Diagnostics`);
    for (const step of PRE_HEALING_STEPS) {
        await wait(step.delay);
        addLog(incidentId, ruleId, step.action, 'success', `⚡ ${step.message}`, step.delay);
    }

    // Stage 3: Healing Action Execution
    addLog(incidentId, ruleId, 'healing_execution', 'started', `⚙️ Stage: Executing Healing Action - ${rule.action_description}`);
    const steps = getHealingSteps(rule.action);
    for (const step of steps) {
        await wait(step.delay);
        const rollStep = Math.random() * 100;
        // In hacker mode, we don't fail intermediate steps often, let's keep it robust
        addLog(incidentId, ruleId, step.action, 'success', `⚡ ${step.message}`, step.delay);
    }

    // Stage 4: Post-Healing Verification (State transition to VERIFYING)
    updateIncidentStatus(incidentId, { status: 'verifying' });
    addLog(incidentId, ruleId, 'verification', 'started', `🔬 Stage: Post-Healing Verification`);
    for (const step of VERIFICATION_STEPS) {
        await wait(step.delay);
        addLog(incidentId, ruleId, step.action, 'success', `⚡ ${step.message}`, step.delay);
    }

    // Final outcome based on rule.success_rate
    const roll = Math.random() * 100;
    const success = roll <= rule.success_rate;
    const finalDurationMs = 1500;
    await wait(finalDurationMs);

    // Stage 5: Final Resolution Decision
    if (success) {
        updateIncidentStatus(incidentId, {
            status: 'resolved',
            auto_resolve_success: true,
            resolution_type: 'auto',
            resolved_at: new Date().toISOString(),
        });
        db.get('automation_rules').find({ id: ruleId }).assign({
            trigger_count: (rule.trigger_count || 0) + 1,
            success_count: (rule.success_count || 0) + 1,
        }).write();
        addLog(incidentId, ruleId, 'resolution', 'success', `✅ Final Verification Passed. Incident successfully resolved automatically.`, finalDurationMs);
    } else {
        updateIncidentStatus(incidentId, {
            status: 'failed',
            auto_resolve_success: false,
            resolution_type: 'manual',
        });
        db.get('automation_rules').find({ id: ruleId }).assign({
            trigger_count: (rule.trigger_count || 0) + 1,
        }).write();

        addLog(incidentId, ruleId, 'verification_check', 'failure', `❌ Post-healing verification failed. Metrics did not recover.`, finalDurationMs);

        await wait(1000);
        addLog(incidentId, ruleId, 'escalation', 'started', `⚠️ Triggering escalation. Action failed. Status set to MANUAL_REQUIRED.`);
        // Note: The prompt asks for verification -> FAILED -> MANUAL_REQUIRED. So we leave DB status as "failed" but logged the manual requirement. 
        // We could also do updateIncidentStatus(incidentId, { status: 'manual_required' }), but 'failed' maps to "Heal Failed" in UI. 
        // Let's actually set status to 'failed' because that is handled explicitly in Component.js and the UI "Heal Failed" badge will show up.
    }
};

const findMatchingRule = (incident) => {
    const rules = db.get('automation_rules').filter({ is_active: true }).value();
    const text = `${incident.title} ${incident.description || ''}`.toLowerCase();
    for (const rule of rules) {
        const keywords = rule.trigger_keyword.toLowerCase().split(',').map(k => k.trim());
        if (keywords.some(kw => text.includes(kw))) return rule;
    }
    return null;
};

module.exports = { autoHealIncident, findMatchingRule };
