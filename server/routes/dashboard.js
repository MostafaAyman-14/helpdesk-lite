import express from 'express';
import prisma from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { TICKET_STATUSES } from '../../src/constants.js';

const router = express.Router();

// GET /api/dashboard/stats
router.get('/stats', requireRole('support_agent', 'manager'), async (req, res) => {
  try {
    // Read-only count of tickets per status using exact locked enum list
    const statusCounts = {};
    for (const status of TICKET_STATUSES) {
      statusCounts[status] = await prisma.ticket.count({ where: { status } });
    }

    // Total tickets count
    const totalTickets = await prisma.ticket.count();

    // Unassigned tickets queue
    const unassignedTickets = await prisma.ticket.findMany({
      where: { assignee_id: null },
      orderBy: { created_at: 'desc' },
      include: {
        reporter: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return res.json({
      statusCounts,
      totalTickets,
      unassignedCount: unassignedTickets.length,
      unassignedTickets,
    });
  } catch (err) {
    console.error('Fetch dashboard stats error:', err);
    return res.status(500).json({ error: 'Failed to load dashboard metrics.' });
  }
});

export default router;
