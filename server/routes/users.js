import express from 'express';
import prisma from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /api/users/agents (List support agents & managers for assignment)
router.get('/agents', requireAuth, async (req, res) => {
  try {
    const agents = await prisma.user.findMany({
      where: {
        role: { in: ['support_agent', 'manager'] },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
      orderBy: { name: 'asc' },
    });

    return res.json({ agents });
  } catch (err) {
    console.error('Fetch support agents error:', err);
    return res.status(500).json({ error: 'Failed to fetch support agents.' });
  }
});

export default router;
