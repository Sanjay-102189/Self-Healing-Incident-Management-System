const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/rules
router.get('/', authenticateToken, (req, res) => {
    try {
        const rules = db.get('automation_rules').value()
            .sort((a, b) => b.trigger_count - a.trigger_count)
            .map(r => ({
                ...r,
                actual_success_rate: r.trigger_count > 0 ? Math.round((r.success_count / r.trigger_count) * 100) : 0
            }));
        res.json(rules);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/rules - Admin only
router.post('/', authenticateToken, requireRole('admin'), (req, res) => {
    try {
        const { name, trigger_keyword, action, action_description, success_rate = 90 } = req.body;
        if (!name || !trigger_keyword || !action || !action_description) {
            return res.status(400).json({ error: 'name, trigger_keyword, action and action_description are required' });
        }
        const id = uuidv4();
        const rule = {
            id, name, trigger_keyword, action, action_description, success_rate,
            trigger_count: 0, success_count: 0, is_active: true,
            created_at: new Date().toISOString()
        };
        db.get('automation_rules').push(rule).write();
        res.status(201).json(rule);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/rules/:id - Admin only
router.patch('/:id', authenticateToken, requireRole('admin'), (req, res) => {
    try {
        const rule = db.get('automation_rules').find({ id: req.params.id }).value();
        if (!rule) return res.status(404).json({ error: 'Rule not found' });
        const { name, trigger_keyword, action, action_description, success_rate, is_active } = req.body;
        const updates = {};
        if (name !== undefined) updates.name = name;
        if (trigger_keyword !== undefined) updates.trigger_keyword = trigger_keyword;
        if (action !== undefined) updates.action = action;
        if (action_description !== undefined) updates.action_description = action_description;
        if (success_rate !== undefined) updates.success_rate = success_rate;
        if (is_active !== undefined) updates.is_active = is_active;
        db.get('automation_rules').find({ id: req.params.id }).assign(updates).write();
        res.json(db.get('automation_rules').find({ id: req.params.id }).value());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/rules/:id - Admin only
router.delete('/:id', authenticateToken, requireRole('admin'), (req, res) => {
    try {
        db.get('automation_rules').remove({ id: req.params.id }).write();
        res.json({ message: 'Rule deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
