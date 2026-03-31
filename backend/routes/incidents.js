const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { autoHealIncident, findMatchingRule } = require('../engine/autoHealer');

const router = express.Router();

// GET /api/incidents
router.get('/', authenticateToken, (req, res) => {
    try {
        const { status, severity, page = 1, limit = 20 } = req.query;
        const users = db.get('users').value();
        const rules = db.get('automation_rules').value();

        let incidents = db.get('incidents').value();

        if (req.user.role === 'user') {
            incidents = incidents.filter(i => i.created_by === req.user.id);
        }
        if (status) incidents = incidents.filter(i => i.status === status);
        if (severity) incidents = incidents.filter(i => i.severity === severity);

        incidents = incidents.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        const total = incidents.length;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const paginated = incidents.slice((pageNum - 1) * limitNum, pageNum * limitNum);

        const enriched = paginated.map(i => ({
            ...i,
            created_by_name: users.find(u => u.id === i.created_by)?.name || 'Unknown',
            engineer_name: i.assigned_engineer_id ? users.find(u => u.id === i.assigned_engineer_id)?.name : null,
            rule_name: i.assigned_rule_id ? rules.find(r => r.id === i.assigned_rule_id)?.name : null,
            rule_action: i.assigned_rule_id ? rules.find(r => r.id === i.assigned_rule_id)?.action : null,
        }));

        res.json({ incidents: enriched, total, page: pageNum, limit: limitNum });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/incidents/:id
router.get('/:id', authenticateToken, (req, res) => {
    try {
        const incident = db.get('incidents').find({ id: req.params.id }).value();
        if (!incident) return res.status(404).json({ error: 'Incident not found' });
        if (req.user.role === 'user' && incident.created_by !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const users = db.get('users').value();
        const rules = db.get('automation_rules').value();

        const rule = incident.assigned_rule_id ? rules.find(r => r.id === incident.assigned_rule_id) : null;
        const logs = db.get('automation_logs').filter({ incident_id: req.params.id }).value()
            .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
            .map(l => ({ ...l, rule_name: l.rule_id ? rules.find(r => r.id === l.rule_id)?.name : null }));

        const comments = db.get('comments').filter({ incident_id: req.params.id }).value()
            .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
            .map(c => ({
                ...c,
                user_name: users.find(u => u.id === c.user_id)?.name || 'Unknown',
                user_role: users.find(u => u.id === c.user_id)?.role || 'user'
            }));

        res.json({
            ...incident,
            created_by_name: users.find(u => u.id === incident.created_by)?.name,
            engineer_name: incident.assigned_engineer_id ? users.find(u => u.id === incident.assigned_engineer_id)?.name : null,
            rule_name: rule?.name,
            rule_action: rule?.action,
            rule_description: rule?.action_description,
            logs,
            comments,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/incidents - Create incident
router.post('/', authenticateToken, (req, res) => {
    try {
        const { title, description, severity = 'medium', category = 'general' } = req.body;
        if (!title) return res.status(400).json({ error: 'Title is required' });

        const id = uuidv4();
        const incident = {
            id, title, description, severity, category,
            status: 'open',
            created_by: req.user.id,
            assigned_rule_id: null,
            assigned_engineer_id: null,
            resolution_type: null,
            resolution_notes: null,
            auto_resolve_attempted: false,
            auto_resolve_success: false,
            auto_resolve_started_at: null,
            resolved_at: null,
            closed_at: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };

        db.get('incidents').push(incident).write();

        // Attempt auto-healing
        const rule = findMatchingRule(incident);
        if (rule) {
            autoHealIncident(id, rule.id).catch(console.error);
            res.status(201).json({
                ...incident,
                healing_triggered: true,
                rule_matched: rule.name,
                message: `Auto-healing initiated with rule: "${rule.name}"`
            });
        } else {
            res.status(201).json({ ...incident, healing_triggered: false });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/incidents/:id
router.patch('/:id', authenticateToken, requireRole('engineer', 'admin'), (req, res) => {
    try {
        const { status, resolution_notes, assigned_engineer_id } = req.body;
        const incident = db.get('incidents').find({ id: req.params.id }).value();
        if (!incident) return res.status(404).json({ error: 'Incident not found' });

        const updates = { updated_at: new Date().toISOString() };

        if (status) {
            updates.status = status;
            if (status === 'resolved') {
                updates.resolution_type = 'manual';
                updates.resolved_at = new Date().toISOString();
            }
            if (status === 'closed') {
                updates.closed_at = new Date().toISOString();
            }
        }
        if (resolution_notes) updates.resolution_notes = resolution_notes;
        if (assigned_engineer_id) updates.assigned_engineer_id = assigned_engineer_id;

        db.get('incidents').find({ id: req.params.id }).assign(updates).write();

        if (status) {
            db.get('automation_logs').push({
                id: uuidv4(),
                incident_id: req.params.id,
                rule_id: null,
                action: 'engineer_override',
                status: 'success',
                message: `👷 Engineer override by ${req.user.name}: Status changed to "${status}"${resolution_notes ? '. Notes: ' + resolution_notes : ''}`,
                duration_ms: null,
                created_at: new Date().toISOString(),
            }).write();
        }

        res.json(db.get('incidents').find({ id: req.params.id }).value());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/incidents/:id/retry-heal
router.post('/:id/retry-heal', authenticateToken, requireRole('engineer', 'admin'), (req, res) => {
    try {
        const incident = db.get('incidents').find({ id: req.params.id }).value();
        if (!incident) return res.status(404).json({ error: 'Incident not found' });
        const rule = findMatchingRule(incident);
        if (!rule) return res.status(400).json({ error: 'No matching automation rule found' });
        autoHealIncident(incident.id, rule.id).catch(console.error);
        res.json({ message: 'Auto-healing re-triggered', rule: rule.name });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/incidents/:id/comments
router.post('/:id/comments', authenticateToken, (req, res) => {
    try {
        const { content } = req.body;
        if (!content) return res.status(400).json({ error: 'Content is required' });
        const id = uuidv4();
        const comment = {
            id, incident_id: req.params.id, user_id: req.user.id, content,
            is_system: false, created_at: new Date().toISOString()
        };
        db.get('comments').push(comment).write();
        const user = db.get('users').find({ id: req.user.id }).value();
        res.status(201).json({ ...comment, user_name: user?.name, user_role: user?.role });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
