import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.ticketComment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.user.deleteMany();

  // Create Users
  const passwordHash = await bcrypt.hash('password123', 10);

  const alice = await prisma.user.create({
    data: {
      name: 'Alice Vance',
      email: 'alice@company.com',
      password_hash: passwordHash,
      role: 'employee',
    },
  });

  const bob = await prisma.user.create({
    data: {
      name: 'Bob Smith',
      email: 'bob@company.com',
      password_hash: passwordHash,
      role: 'support_agent',
    },
  });

  const charlie = await prisma.user.create({
    data: {
      name: 'Charlie Brown',
      email: 'charlie@company.com',
      password_hash: passwordHash,
      role: 'support_agent',
    },
  });

  const dana = await prisma.user.create({
    data: {
      name: 'Dana White',
      email: 'dana@company.com',
      password_hash: passwordHash,
      role: 'manager',
    },
  });

  console.log('Users created:');
  console.log('  - Employee: alice@company.com / password123');
  console.log('  - Support Agent: bob@company.com / password123');
  console.log('  - Support Agent: charlie@company.com / password123');
  console.log('  - Manager: dana@company.com / password123');

  // Create Tickets
  const ticket1 = await prisma.ticket.create({
    data: {
      title: 'Laptop screen flickering after system update',
      description: 'The primary display flickers rapidly when running graphic-intensive tools or video calls.',
      category: 'Hardware',
      status: 'Request Intake',
      priority: 'High',
      reporter_id: alice.id,
      assignee_id: null,
    },
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      title: 'Need access to Figma Product Design workspace',
      description: 'Requesting edit permission for the UX design system workspace in Figma.',
      category: 'Access',
      status: 'Request Intake',
      priority: 'Medium',
      reporter_id: alice.id,
      assignee_id: bob.id,
    },
  });

  const ticket3 = await prisma.ticket.create({
    data: {
      title: 'VPN connection drops every 10 minutes',
      description: 'Corporate VPN disconnects repeatedly during peak afternoon hours.',
      category: 'Software',
      status: 'In Progress',
      priority: 'High',
      reporter_id: alice.id,
      assignee_id: bob.id,
    },
  });

  const ticket4 = await prisma.ticket.create({
    data: {
      title: 'Request for secondary 27-inch 4K monitor',
      description: 'Hardware equipment request for home setup to increase productivity.',
      category: 'Hardware',
      status: 'Waiting on Requester',
      priority: 'Low',
      reporter_id: alice.id,
      assignee_id: charlie.id,
    },
  });

  const ticket5 = await prisma.ticket.create({
    data: {
      title: 'Email account locked out after multiple attempts',
      description: 'User locked out of corporate email account.',
      category: 'Access',
      status: 'Resolved',
      priority: 'High',
      reporter_id: alice.id,
      assignee_id: bob.id,
    },
  });

  const ticket6 = await prisma.ticket.create({
    data: {
      title: 'Software license request for Adobe Creative Cloud',
      description: 'Annual license procurement for design assets.',
      category: 'Software',
      status: 'Closed',
      priority: 'Medium',
      reporter_id: alice.id,
      assignee_id: charlie.id,
    },
  });

  // Create Comments
  await prisma.ticketComment.create({
    data: {
      ticket_id: ticket3.id,
      author_id: bob.id,
      body: 'Investigating network gateway logs. Could you confirm your current OS version and VPN client build?',
    },
  });

  await prisma.ticketComment.create({
    data: {
      ticket_id: ticket3.id,
      author_id: alice.id,
      body: 'I am running macOS Sonoma 14.2 with Tunnelblick client v3.8.',
    },
  });

  await prisma.ticketComment.create({
    data: {
      ticket_id: ticket4.id,
      author_id: charlie.id,
      body: 'Please provide manager sign-off approval and your current shipping address.',
    },
  });

  await prisma.ticketComment.create({
    data: {
      ticket_id: ticket5.id,
      author_id: bob.id,
      body: 'Reason for resolution: Reset user credentials and issued temporary passkey via encrypted SMS.',
    },
  });

  await prisma.ticketComment.create({
    data: {
      ticket_id: ticket6.id,
      author_id: charlie.id,
      body: 'Reason for closure: Creative Cloud seat assigned and verified active. Ticket closed.',
    },
  });

  // Create Notifications
  await prisma.notification.create({
    data: {
      user_id: bob.id,
      ticket_id: ticket2.id,
      message: `You were assigned to ticket: "${ticket2.title}"`,
      read: false,
    },
  });

  await prisma.notification.create({
    data: {
      user_id: bob.id,
      ticket_id: ticket3.id,
      message: `You were assigned to ticket: "${ticket3.title}"`,
      read: true,
    },
  });

  await prisma.notification.create({
    data: {
      user_id: alice.id,
      ticket_id: ticket5.id,
      message: `Ticket status updated to "Resolved": "${ticket5.title}"`,
      read: false,
    },
  });

  console.log('Database seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
