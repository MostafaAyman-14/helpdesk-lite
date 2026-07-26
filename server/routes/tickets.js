import express from 'express';
import prisma from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { TICKET_STATUSES, TICKET_CATEGORIES, TICKET_PRIORITIES } from '../../src/constants.js';

const router = express.Router();

// GET /api/tickets (Filterable list)
router.get('/', requireAuth, async (req, res) => {
  try {
    const { status, category, priority, assignee, search } = req.query;
    const { userId, role } = req.session;

    const where = {};

    // Role-based visibility: Employees only see their own tickets
    if (role === 'employee') {
      where.reporter_id = userId;
    } else if (assignee) {
      if (assignee === 'unassigned') {
        where.assignee_id = null;
      } else if (assignee === 'me') {
        where.assignee_id = userId;
      } else {
        where.assignee_id = assignee;
      }
    }

    if (status && TICKET_STATUSES.includes(status)) {
      where.status = status;
    }

    if (category && TICKET_CATEGORIES.includes(category)) {
      where.category = category;
    }

    if (priority && TICKET_PRIORITIES.includes(priority)) {
      where.priority = priority;
    }

    if (search && search.trim() !== '') {
      const q = search.trim();
      where.OR = [
        { title: { contains: q } },
        { description: { contains: q } },
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        reporter: { select: { id: true, name: true, email: true, role: true } },
        assignee: { select: { id: true, name: true, email: true, role: true } },
        _count: { select: { comments: true } },
      },
    });

    return res.json({ tickets });
  } catch (err) {
    console.error('Fetch tickets error:', err);
    return res.status(500).json({ error: 'Failed to fetch tickets.' });
  }
});

// POST /api/tickets (Request Intake)
router.post('/', requireAuth, async (req, res) => {
  try {
    const { title, description, category, priority } = req.body;
    const reporter_id = req.session.userId;

    // Validation
    const errors = {};
    if (!title || !title.trim()) errors.title = 'Title is required.';
    if (!description || !description.trim()) errors.description = 'Description is required.';
    if (!category || !TICKET_CATEGORIES.includes(category)) {
      errors.category = `Category must be one of: ${TICKET_CATEGORIES.join(', ')}`;
    }
    const ticketPriority = (priority && TICKET_PRIORITIES.includes(priority)) ? priority : 'Medium';

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: 'Validation failed', errors });
    }

    // Create ticket strictly with status "Request Intake"
    const ticket = await prisma.ticket.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        category,
        priority: ticketPriority,
        status: 'Request Intake',
        reporter_id,
      },
      include: {
        reporter: { select: { id: true, name: true, email: true, role: true } },
        assignee: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return res.status(201).json({ ticket });
  } catch (err) {
    console.error('Create ticket error:', err);
    return res.status(500).json({ error: 'Failed to submit support ticket.' });
  }
});

// GET /api/tickets/:id (Ticket Detail)
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role } = req.session;

    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        reporter: { select: { id: true, name: true, email: true, role: true } },
        assignee: { select: { id: true, name: true, email: true, role: true } },
        comments: {
          orderBy: { created_at: 'asc' },
          include: {
            author: { select: { id: true, name: true, email: true, role: true } },
          },
        },
      },
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    // Employees can only view their own tickets
    if (role === 'employee' && ticket.reporter_id !== userId) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    return res.json({ ticket });
  } catch (err) {
    console.error('Get ticket detail error:', err);
    return res.status(500).json({ error: 'Failed to fetch ticket details.' });
  }
});

// PATCH /api/tickets/:id/status (Lifecycle status transition)
router.patch('/:id/status', requireRole('support_agent', 'manager'), async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;
    const author_id = req.session.userId;

    if (!status || !TICKET_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${TICKET_STATUSES.join(', ')}` });
    }

    // Require reason comment when resolving or closing
    if ((status === 'Resolved' || status === 'Closed') && (!reason || !reason.trim())) {
      return res.status(400).json({ error: `A reason comment is required to set status to "${status}".` });
    }

    const existingTicket = await prisma.ticket.findUnique({ where: { id } });
    if (!existingTicket) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id },
      data: { status },
      include: {
        reporter: { select: { id: true, name: true, email: true, role: true } },
        assignee: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    // If reason provided, save as a comment
    if (reason && reason.trim()) {
      await prisma.ticketComment.create({
        data: {
          ticket_id: id,
          author_id,
          body: `[Status changed to ${status}] ${reason.trim()}`,
        },
      });
    }

    // Create notification for reporter (if updated by someone else, or always inform reporter)
    if (existingTicket.reporter_id) {
      await prisma.notification.create({
        data: {
          user_id: existingTicket.reporter_id,
          ticket_id: id,
          message: `Ticket status updated to "${status}": "${existingTicket.title}"`,
        },
      });
    }

    return res.json({ ticket: updatedTicket });
  } catch (err) {
    console.error('Update status error:', err);
    return res.status(500).json({ error: 'Failed to update ticket status.' });
  }
});

// PATCH /api/tickets/:id/assign (Manual assignment)
router.patch('/:id/assign', requireRole('support_agent', 'manager'), async (req, res) => {
  try {
    const { id } = req.params;
    const { assignee_id } = req.body;

    const existingTicket = await prisma.ticket.findUnique({ where: { id } });
    if (!existingTicket) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    let assigneeUser = null;
    if (assignee_id) {
      assigneeUser = await prisma.user.findUnique({ where: { id: assignee_id } });
      if (!assigneeUser || (assigneeUser.role !== 'support_agent' && assigneeUser.role !== 'manager')) {
        return res.status(400).json({ error: 'Assignee must be a valid support agent or manager.' });
      }
    }

    // Assigning does NOT change ticket status!
    const updatedTicket = await prisma.ticket.update({
      where: { id },
      data: { assignee_id: assignee_id || null },
      include: {
        reporter: { select: { id: true, name: true, email: true, role: true } },
        assignee: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    // Send in-app notification to new assignee
    if (assignee_id) {
      await prisma.notification.create({
        data: {
          user_id: assignee_id,
          ticket_id: id,
          message: `You were assigned to ticket: "${existingTicket.title}"`,
        },
      });
    }

    return res.json({ ticket: updatedTicket });
  } catch (err) {
    console.error('Assign ticket error:', err);
    return res.status(500).json({ error: 'Failed to assign ticket.' });
  }
});

// POST /api/tickets/:id/comments (Add comment)
router.post('/:id/comments', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { body } = req.body;
    const author_id = req.session.userId;
    const role = req.session.role;

    if (!body || !body.trim()) {
      return res.status(400).json({ error: 'Comment body cannot be empty.' });
    }

    const ticket = await prisma.ticket.findUnique({ where: { id } });
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    // Access check for employees
    if (role === 'employee' && ticket.reporter_id !== author_id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const comment = await prisma.ticketComment.create({
      data: {
        ticket_id: id,
        author_id,
        body: body.trim(),
      },
      include: {
        author: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return res.status(201).json({ comment });
  } catch (err) {
    console.error('Add comment error:', err);
    return res.status(500).json({ error: 'Failed to add comment.' });
  }
});

export default router;
