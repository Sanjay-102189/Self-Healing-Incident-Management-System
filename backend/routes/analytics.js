const express = require('express');
const db = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/analytics/dashboard
router.get('/dashboard', authenticateToken, requireRole('engineer', 'admin'), (req, res) => {
  try {
    const incidents = db.get('incidents').value();
    const rules = db.get('automation_rules').value();
    const logs = db.get('automation_logs').value();
    const users = db.get('users').value();

    const total = incidents.length;

    // By status
    const byStatus = ['open', 'auto_resolving', 'resolved', 'closed', 'failed'].map(status => ({
      status,
      count: incidents.filter(i => i.status === status).length
    }));

    // By severity
    const bySeverity = ['critical', 'high', 'medium', 'low'].map(severity => ({
      severity,
      count: incidents.filter(i => i.severity === severity).length
    }));

    const autoResolved = incidents.filter(i => i.resolution_type === 'auto' && i.status === 'resolved').length;
    const manualResolved = incidents.filter(i => i.resolution_type === 'manual' && i.status === 'resolved').length;
    const autoAttempted = incidents.filter(i => i.auto_resolve_attempted).length;
    const autoSucceeded = incidents.filter(i => i.auto_resolve_success).length;
    const failedHeal = incidents.filter(i => i.status === 'failed').length;

    // Top rules
    const topRules = rules.sort((a, b) => b.trigger_count - a.trigger_count).slice(0, 5).map(r => ({
      ...r,
      success_rate: r.trigger_count > 0 ? Math.round((r.success_count / r.trigger_count) * 100) : 0
    }));

    // Recent logs
    const recentLogs = logs
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 20)
      .map(l => ({
        ...l,
        incident_title: incidents.find(i => i.id === l.incident_id)?.title || '',
        rule_name: l.rule_id ? rules.find(r => r.id === l.rule_id)?.name : null,
      }));

    // Avg resolution time in minutes
    const resolved = incidents.filter(i => i.resolved_at && i.created_at);
    const avgResolutionTime = resolved.length > 0
      ? Math.round(resolved.reduce((sum, i) => {
        return sum + (new Date(i.resolved_at) - new Date(i.created_at)) / 1000 / 60;
      }, 0) / resolved.length)
      : 0;

    const recentIncidents = incidents
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 10)
      .map(i => ({
        ...i,
        created_by_name: users.find(u => u.id === i.created_by)?.name || 'Unknown'
      }));

    const totalResolved = autoResolved + manualResolved;
    const autoResolutionRate = totalResolved > 0 ? Math.round((autoResolved / totalResolved) * 100) : 0;

    res.json({
      total, byStatus, bySeverity,
      autoResolved, manualResolved, autoAttempted, autoSucceeded, failedHeal,
      topRules, recentLogs, avgResolutionTime, recentIncidents, autoResolutionRate,
      totalEngineers: users.filter(u => u.role === 'engineer').length,
      totalUsers: users.filter(u => u.role === 'user').length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/logs
router.get('/logs', authenticateToken, requireRole('engineer', 'admin'), (req, res) => {
  try {
    const { incident_id, status, page = 1, limit = 50 } = req.query;
    const incidents = db.get('incidents').value();
    const rules = db.get('automation_rules').value();

    let logs = db.get('automation_logs').value();
    if (incident_id) logs = logs.filter(l => l.incident_id === incident_id);
    if (status) logs = logs.filter(l => l.status === status);

    logs = logs
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(l => ({
        ...l,
        incident_title: incidents.find(i => i.id === l.incident_id)?.title || '',
        rule_name: l.rule_id ? rules.find(r => r.id === l.rule_id)?.name : null,
      }));

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    res.json(logs.slice((pageNum - 1) * limitNum, pageNum * limitNum));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analytics/users - Admin only
router.get('/users', authenticateToken, requireRole('admin'), (req, res) => {
  try {
    const incidents = db.get('incidents').value();
    const users = db.get('users').value().map(({ password, ...u }) => ({
      ...u,
      incident_count: incidents.filter(i => i.created_by === u.id).length
    })).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
