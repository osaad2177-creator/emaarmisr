const express = require('express');
const router = express.Router();
const { getFirebase } = require('../config/firebase');
const { authenticate } = require('../middleware/auth');

router.get('/stats', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();

    const [ticketsSnap, storesSnap, notificationsSnap] = await Promise.all([
      db.collection('tickets').get(),
      db.collection('stores').where('deleted', '==', false).get(),
      db.collection('notifications').where('read', '==', false).get(),
    ]);

    const tickets = ticketsSnap.docs.map(d => d.data());
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();

    // Recent tickets trend (last 7 days)
    const recentTickets = tickets.filter(t => t.createdAt >= weekAgo);

    const stats = {
      tickets: {
        total: tickets.length,
        open: tickets.filter(t => t.status === 'open').length,
        in_progress: tickets.filter(t => t.status === 'in_progress').length,
        done: tickets.filter(t => t.status === 'done').length,
        not_done: tickets.filter(t => t.status === 'not_done').length,
        delayed: tickets.filter(t =>
          t.dueDate && new Date(t.dueDate) < now && t.status !== 'done'
        ).length,
        highPriority: tickets.filter(t => t.priority === 'high' && t.status !== 'done').length,
      },
      stores: {
        total: storesSnap.size,
      },
      notifications: {
        unread: notificationsSnap.size,
      },
      recentActivity: recentTickets.length,
      completionRate: tickets.length > 0
        ? Math.round((tickets.filter(t => t.status === 'done').length / tickets.length) * 100)
        : 0,
      byCategory: {
        maintenance: tickets.filter(t => t.category === 'maintenance').length,
        cleaning: tickets.filter(t => t.category === 'cleaning').length,
        retail: tickets.filter(t => t.category === 'retail').length,
      },
    };

    // Recent tickets for activity feed
    const recentList = tickets
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10)
      .map(t => ({
        title: t.title,
        status: t.status,
        priority: t.priority,
        category: t.category,
        createdAt: t.createdAt,
        storeName: t.storeName,
      }));

    res.json({ success: true, stats, recentTickets: recentList });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
