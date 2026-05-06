const cron = require('node-cron');
const { getFirebase } = require('../config/firebase');

// Run every day at 9 AM
cron.schedule('0 9 * * *', async () => {
  console.log('Running follow-up check...');
  try {
    const { db } = getFirebase();

    // Find open tickets older than 24 hours
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const snap = await db.collection('tickets')
      .where('status', 'in', ['open', 'in_progress'])
      .where('updatedAt', '<=', cutoff)
      .get();

    const batch = db.batch();
    const notificationsToAdd = [];

    snap.docs.forEach(doc => {
      const ticket = doc.data();
      const followUpCount = (ticket.followUpCount || 0) + 1;

      batch.update(doc.ref, {
        followUpCount,
        lastFollowUp: new Date().toISOString(),
      });

      notificationsToAdd.push({
        type: 'follow_up',
        title: `Follow-up Required (${followUpCount}x)`,
        message: `Ticket "${ticket.title}" has been ${ticket.status} for over 24 hours`,
        ticketId: doc.id,
        team: ticket.assignedTeam || '',
        priority: ticket.priority,
        read: false,
        createdAt: new Date().toISOString(),
      });
    });

    await batch.commit();

    for (const notif of notificationsToAdd) {
      await db.collection('notifications').add(notif);
    }

    console.log(`Follow-up reminders sent for ${snap.size} tickets`);
  } catch (error) {
    console.error('Cron job error:', error);
  }
});

// Auto-generate weekly report every Sunday at 11 PM
cron.schedule('0 23 * * 0', async () => {
  console.log('Generating weekly report...');
  try {
    const { db } = getFirebase();
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const snap = await db.collection('tickets')
      .where('createdAt', '>=', weekAgo.toISOString())
      .get();

    const tickets = snap.docs.map(d => d.data());

    await db.collection('reports').add({
      type: 'weekly_auto',
      period: {
        start: weekAgo.toISOString().split('T')[0],
        end: now.toISOString().split('T')[0],
      },
      stats: {
        total: tickets.length,
        done: tickets.filter(t => t.status === 'done').length,
        open: tickets.filter(t => t.status === 'open').length,
        in_progress: tickets.filter(t => t.status === 'in_progress').length,
      },
      generatedAt: now.toISOString(),
      generatedBy: 'system',
    });

    console.log('Weekly report generated');
  } catch (error) {
    console.error('Weekly report error:', error);
  }
});

console.log('✅ Cron jobs initialized');
