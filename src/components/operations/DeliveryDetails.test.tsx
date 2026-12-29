// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { Operation } from '../../api/observability';
import { DeliveryDetails } from './DeliveryDetails';
import { operationStatuses, requiresHistory } from './model';

afterEach(cleanup);

it('keeps rejected messages in past failures and separate from permanent failures', () => {
  for (const outcome of ['rejected', 'permanent_failure', 'transient_failure', 'expired']) {
    expect(operationStatuses['push-deliveries']).toContain(outcome);
    expect(requiresHistory('push-deliveries', outcome)).toBe(false);
  }
  expect(requiresHistory('push-deliveries', 'delivered')).toBe(true);
  expect(operationStatuses.reminders).not.toContain('rejected');
  expect(requiresHistory('reminders', 'expired')).toBe(true);
});

it('distinguishes a message rejection from a stale registration in the attempt detail', () => {
  const attempt: Operation = {
    id: '1',
    kind: 'push-deliveries',
    status: 'rejected',
    userProfileId: null,
    workspaceId: null,
    taskId: null,
    attachmentId: null,
    reminderId: null,
    provider: 'fcm',
    attemptCount: null,
    createdAt: '2026-12-12T12:00:00Z',
    updatedAt: null,
    scheduledAt: null,
    nextAttemptAt: null,
    lockedUntil: null,
    completedAt: null,
    canceledAt: null,
    expiresAt: null,
    errorCode: 'fcm_invalid_request',
    reason: null,
    attentionReason: 'historical_failure',
    assessedAt: '2026-12-12T13:00:00Z',
  };
  const view = render(<DeliveryDetails item={attempt} />);
  expect(screen.getByText('Rejected')).toBeTruthy();
  expect(screen.getByText(/kept the registration/)).toBeTruthy();
  expect(screen.queryByText(/reopen the app/)).toBeNull();

  view.rerender(
    <DeliveryDetails
      item={{ ...attempt, status: 'permanent_failure', errorCode: 'fcm_unregistered' }}
    />,
  );
  expect(screen.getByText('Permanent failure')).toBeTruthy();
  expect(screen.queryByText(/kept the registration/)).toBeNull();
  expect(screen.getByText(/reopen the app/)).toBeTruthy();
});
