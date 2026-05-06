const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getFirebase } = require('../config/firebase');
const { authenticate, requireRole } = require('../middleware/auth');

// Get all tickets with filters
router.get('/', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const { status, category, priority, storeId, assignedTeam, search } = req.query;

    let query = db.collection('tickets');

    if (status) query = query.where('status', '==', status);
    if (category) query = query.where('category', '==', category);
    if (priority) query = query.where('priority', '==', priority);
    if (storeId) query = query.where('storeId', '==', storeId);
    if (assignedTeam) query = query.where('assignedTeam', '==', assignedTeam);

    const snap = await query.orderBy('createdAt', 'desc').get();
    let tickets = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    if (search) {
      const s = search.toLowerCase();
      tickets = tickets.filter(t =>
        t.title?.toLowerCase().includes(s) ||
        t.description?.toLowerCase().includes(s)
      );
    }

    res.json({ success: true, tickets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get single ticket
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const doc = await db.collection('tickets').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'Ticket not found' });

    // Get ticket comments/history
    const historySnap = await db.collection('tickets').doc(req.params.id)
      .collection('history').orderBy('timestamp', 'asc').get();
    const history = historySnap.docs.map(d => ({ id: d.id, ...d.data() }));

    res.json({ success: true, ticket: { id: doc.id, ...doc.data() }, history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create ticket
router.post('/', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const { title, description, category, priority, storeId, storeName, assignedTeam, images } = req.body;

    if (!title || !category || !priority) {
      return res.status(400).json({ success: false, message: 'Title, category, and priority are required' });
    }

    const ticketId = uuidv4();
    const ticketData = {
      title,
      description: description || '',
      category,
      priority,
      storeId: storeId || '',
      storeName: storeName || '',
      assignedTeam: assignedTeam || '',
      images: images || [],
      status: 'open',
      createdAt: new Date().toISOString(),
      createdBy: req.user.uid,
      createdByName: req.user.displayName || req.user.email,
      updatedAt: new Date().toISOString(),
      followUpCount: 0,
      lastFollowUp: null,
      dueDate: null,
      resolvedAt: null,
    };

    await db.collection('tickets').doc(ticketId).set(ticketData);

    // Log creation in history
    await db.collection('tickets').doc(ticketId).collection('history').add({
      action: 'created',
      by: req.user.displayName || req.user.email,
      byUid: req.user.uid,
      timestamp: new Date().toISOString(),
      note: 'Ticket created',
    });

    // Create notification for assigned team
    if (assignedTeam) {
      await db.collection('notifications').add({
        type: 'new_ticket',
        title: 'New Ticket Assigned',
        message: `New ${priority} priority ticket: ${title}`,
        ticketId,
        team: assignedTeam,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    res.json({ success: true, ticket: { id: ticketId, ...ticketData } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update ticket
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const { title, description, category, priority, assignedTeam, dueDate, images } = req.body;

    const updates = {
      ...(title && { title }),
      ...(description !== undefined && { description }),
      ...(category && { category }),
      ...(priority && { priority }),
      ...(assignedTeam !== undefined && { assignedTeam }),
      ...(dueDate !== undefined && { dueDate }),
      ...(images && { images }),
      updatedAt: new Date().toISOString(),
      updatedBy: req.user.uid,
    };

    await db.collection('tickets').doc(req.params.id).update(updates);

    await db.collection('tickets').doc(req.params.id).collection('history').add({
      action: 'updated',
      by: req.user.displayName || req.user.email,
      byUid: req.user.uid,
      timestamp: new Date().toISOString(),
      changes: Object.keys(updates).filter(k => k !== 'updatedAt' && k !== 'updatedBy'),
    });

    res.json({ success: true, message: 'Ticket updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update ticket status
router.patch('/:id/status', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const { status, note } = req.body;
    const validStatuses = ['open', 'in_progress', 'done', 'not_done'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const updates = {
      status,
      updatedAt: new Date().toISOString(),
      updatedBy: req.user.uid,
    };

    if (status === 'done') {
      updates.resolvedAt = new Date().toISOString();
      updates.resolvedBy = req.user.uid;
    }

    await db.collection('tickets').doc(req.params.id).update(updates);

    await db.collection('tickets').doc(req.params.id).collection('history').add({
      action: 'status_changed',
      by: req.user.displayName || req.user.email,
      byUid: req.user.uid,
      timestamp: new Date().toISOString(),
      newStatus: status,
      note: note || '',
    });

    // Notify if done
    if (status === 'done') {
      const ticketDoc = await db.collection('tickets').doc(req.params.id).get();
      const ticket = ticketDoc.data();
      await db.collection('notifications').add({
        type: 'ticket_resolved',
        title: 'Ticket Resolved',
        message: `Ticket "${ticket.title}" has been marked as done`,
        ticketId: req.params.id,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    res.json({ success: true, message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Add comment to ticket
router.post('/:id/comments', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const { text, image } = req.body;

    await db.collection('tickets').doc(req.params.id).collection('history').add({
      action: 'comment',
      by: req.user.displayName || req.user.email,
      byUid: req.user.uid,
      timestamp: new Date().toISOString(),
      text: text || '',
      image: image || null,
    });

    await db.collection('tickets').doc(req.params.id).update({
      updatedAt: new Date().toISOString(),
    });

    res.json({ success: true, message: 'Comment added' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete ticket (admin only)
router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { db } = getFirebase();
    await db.collection('tickets').doc(req.params.id).delete();
    res.json({ success: true, message: 'Ticket deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get ticket stats
router.get('/stats/summary', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const snap = await db.collection('tickets').get();
    const tickets = snap.docs.map(d => d.data());

    const stats = {
      total: tickets.length,
      open: tickets.filter(t => t.status === 'open').length,
      in_progress: tickets.filter(t => t.status === 'in_progress').length,
      done: tickets.filter(t => t.status === 'done').length,
      not_done: tickets.filter(t => t.status === 'not_done').length,
      byCategory: {
        maintenance: tickets.filter(t => t.category === 'maintenance').length,
        cleaning: tickets.filter(t => t.category === 'cleaning').length,
        retail: tickets.filter(t => t.category === 'retail').length,
      },
      byPriority: {
        high: tickets.filter(t => t.priority === 'high').length,
        medium: tickets.filter(t => t.priority === 'medium').length,
        low: tickets.filter(t => t.priority === 'low').length,
      },
    };

    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
