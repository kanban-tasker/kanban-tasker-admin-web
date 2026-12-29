// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { DeploymentActivityPanel } from './DeploymentActivityPanel';

afterEach(cleanup);

it('distinguishes a quiet queue from an unavailable assessment', () => {
  const snapshot = {
    assessedAt: '2026-11-12T12:00:00Z',
    accountsSeen30Minutes: 0,
    remindersNextHour: 0,
    remindersNextTwoHours: 0,
    processing: 0,
    overdue: 0,
    oldestOverdueSeconds: null,
  };
  const view = render(<DeploymentActivityPanel loading={false} activity={snapshot} />);
  expect(screen.getByText('0 processing, 0 overdue')).toBeTruthy();
  expect(screen.queryByText(/oldest overdue/i)).toBeNull();
  view.rerender(<DeploymentActivityPanel loading={false} />);
  expect(screen.getByRole('alert').textContent).toContain('unavailable');
  expect(screen.queryByText('0 processing, 0 overdue')).toBeNull();
});
