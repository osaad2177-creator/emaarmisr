const express = require('express');
const router = express.Router();
const { getFirebase } = require('../config/firebase');
const { authenticate, requireRole } = require('../middleware/auth');

// Get all contacts
router.get('/', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const { type, search } = req.query;
    let query = db.collection('contacts').where('deleted', '==', false);
    if (type) query = query.where('type', '==', type);

    const snap = await query.orderBy('name', 'asc').get();
    let contacts = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    if (search) {
      const s = search.toLowerCase();
      contacts = contacts.filter(c =>
        c.name?.toLowerCase().includes(s) ||
        c.company?.toLowerCase().includes(s) ||
        c.phone?.includes(s)
      );
    }

    res.json({ success: true, contacts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', authenticate, requireRole('admin', 'manager'), async (req, res) => {
  try {
    const { db } = getFirebase();
    const { name, phone, email, company, type, notes } = req.body;
    if (!name || !type) return res.status(400).json({ success: false, message: 'Name and type required' });

    const ref = await db.collection('contacts').add({
      name, phone: phone || '', email: email || '', company: company || '',
      type, notes: notes || '', deleted: false,
      createdAt: new Date().toISOString(), createdBy: req.user.uid,
    });

    res.json({ success: true, id: ref.id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', authenticate, requireRole('admin', 'manager'), async (req, res) => {
  try {
    const { db } = getFirebase();
    const { name, phone, email, company, type, notes } = req.body;
    await db.collection('contacts').doc(req.params.id).update({
      ...(name && { name }), ...(phone !== undefined && { phone }),
      ...(email !== undefined && { email }), ...(company !== undefined && { company }),
      ...(type && { type }), ...(notes !== undefined && { notes }),
      updatedAt: new Date().toISOString(),
    });
    res.json({ success: true, message: 'Contact updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { db } = getFirebase();
    await db.collection('contacts').doc(req.params.id).update({ deleted: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
