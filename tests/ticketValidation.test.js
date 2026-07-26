import test from 'node:test';
import assert from 'node:assert/strict';
import { TICKET_STATUSES, TICKET_CATEGORIES, TICKET_PRIORITIES, USER_ROLES } from '../src/constants.js';

test('Ticket Status Enum matches single source of truth requirements', () => {
  const expectedStatuses = [
    'Request Intake',
    'In Progress',
    'Waiting on Requester',
    'Resolved',
    'Closed'
  ];
  assert.deepEqual([...TICKET_STATUSES], expectedStatuses);
});

test('Ticket Category Enum matches single source of truth requirements', () => {
  const expectedCategories = ['Hardware', 'Software', 'Access', 'Other'];
  assert.deepEqual([...TICKET_CATEGORIES], expectedCategories);
});

test('Ticket Priority Enum matches single source of truth requirements', () => {
  const expectedPriorities = ['Low', 'Medium', 'High'];
  assert.deepEqual([...TICKET_PRIORITIES], expectedPriorities);
});

test('User Roles match expected roles', () => {
  const expectedRoles = ['employee', 'support_agent', 'manager'];
  assert.deepEqual([...USER_ROLES], expectedRoles);
});
