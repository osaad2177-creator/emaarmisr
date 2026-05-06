const express = require('express');
const router = express.Router();
const { getFirebase } = require('../config/firebase');
const { authenticate } = require('../middleware/auth');

// NOTIFICATIONS
router.get('/', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const snap = await db.collection('notifications')
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();
    const notifications = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    res.json({ success: true, notifications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    await db.collection('notifications').doc(req.params.id).update({ read: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/mark-all-read', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const snap = await db.collection('notifications').where('read', '==', false).get();
    const batch = db.batch();
    snap.docs.forEach(d => batch.update(d.ref, { read: true }));
    await batch.commit();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
