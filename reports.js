const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const { getFirebase } = require('../config/firebase');
const { authenticate, requireRole } = require('../middleware/auth');

// Get all reports
router.get('/', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const snap = await db.collection('reports').orderBy('date', 'desc').limit(50).get();
    const reports = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    res.json({ success: true, reports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Submit daily report
router.post('/daily', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const { date, summary, ticketsClosed, ticketsOpened, notes, storeVisits, issues } = req.body;

    const ref = await db.collection('reports').add({
      type: 'daily',
      date: date || new Date().toISOString().split('T')[0],
      summary: summary || '',
      ticketsClosed: ticketsClosed || 0,
      ticketsOpened: ticketsOpened || 0,
      notes: notes || '',
      storeVisits: storeVisits || [],
      issues: issues || [],
      submittedBy: req.user.uid,
      submittedByName: req.user.displayName || req.user.email,
      createdAt: new Date().toISOString(),
    });

    res.json({ success: true, id: ref.id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Generate weekly report
router.get('/weekly', authenticate, async (req, res) => {
  try {
    const { db } = getFirebase();
    const { startDate, endDate } = req.query;

    const start = startDate || getWeekStart();
    const end = endDate || new Date().toISOString().split('T')[0];

    const ticketsSnap = await db.collection('tickets')
      .where('createdAt', '>=', start)
      .where('createdAt', '<=', end + 'T23:59:59Z')
      .get();

    const tickets = ticketsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const reportsSnap = await db.collection('reports')
      .where('type', '==', 'daily')
      .where('date', '>=', start)
      .where('date', '<=', end)
      .get();

    const dailyReports = reportsSnap.docs.map(d => d.data());

    const weeklyStats = {
      period: { start, end },
      tickets: {
        total: tickets.length,
        open: tickets.filter(t => t.status === 'open').length,
        in_progress: tickets.filter(t => t.status === 'in_progress').length,
        done: tickets.filter(t => t.status === 'done').length,
        not_done: tickets.filter(t => t.status === 'not_done').length,
      },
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
      dailyReports: dailyReports.length,
      completionRate: tickets.length > 0
        ? Math.round((tickets.filter(t => t.status === 'done').length / tickets.length) * 100)
        : 0,
    };

    res.json({ success: true, report: weeklyStats, tickets, dailyReports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Export report as PDF
router.post('/export/pdf', authenticate, async (req, res) => {
  try {
    const { title, period, stats, tickets } = req.body;

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=report-${Date.now()}.pdf`);
    doc.pipe(res);

    // Header
    doc.fontSize(24).font('Helvetica-Bold').text('Retail Operations Report', { align: 'center' });
    doc.fontSize(12).font('Helvetica').text(title || '', { align: 'center' });
    doc.moveDown();
    doc.text(`Period: ${period?.start || ''} to ${period?.end || ''}`, { align: 'center' });
    doc.moveDown(2);

    // Stats section
    if (stats) {
      doc.fontSize(16).font('Helvetica-Bold').text('Summary Statistics');
      doc.moveDown(0.5);

      const drawStat = (label, value) => {
        doc.fontSize(12).font('Helvetica').text(`${label}: `, { continued: true });
        doc.font('Helvetica-Bold').text(`${value}`);
      };

      drawStat('Total Tickets', stats.tickets?.total || 0);
      drawStat('Open', stats.tickets?.open || 0);
      drawStat('In Progress', stats.tickets?.in_progress || 0);
      drawStat('Completed', stats.tickets?.done || 0);
      drawStat('Completion Rate', `${stats.completionRate || 0}%`);
      doc.moveDown();

      doc.fontSize(14).font('Helvetica-Bold').text('By Category');
      drawStat('Maintenance', stats.byCategory?.maintenance || 0);
      drawStat('Cleaning', stats.byCategory?.cleaning || 0);
      drawStat('Retail', stats.byCategory?.retail || 0);
      doc.moveDown();
    }

    // Tickets list
    if (tickets && tickets.length > 0) {
      doc.addPage();
      doc.fontSize(16).font('Helvetica-Bold').text('Tickets Detail');
      doc.moveDown();

      tickets.slice(0, 50).forEach((ticket, i) => {
        doc.fontSize(11).font('Helvetica-Bold').text(`${i + 1}. ${ticket.title}`);
        doc.fontSize(10).font('Helvetica')
          .text(`Status: ${ticket.status} | Priority: ${ticket.priority} | Category: ${ticket.category}`);
        if (ticket.storeName) doc.text(`Store: ${ticket.storeName}`);
        doc.text(`Created: ${new Date(ticket.createdAt).toLocaleDateString()}`);
        doc.moveDown(0.5);
      });
    }

    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

function getWeekStart() {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split('T')[0];
}

module.exports = router;
