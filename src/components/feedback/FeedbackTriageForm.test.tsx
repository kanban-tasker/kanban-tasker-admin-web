// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { ApiError, request } from '../../api/client';
import type { FeedbackTriage } from '../../api/adminServices';
import { FeedbackTriageForm } from './FeedbackTriageForm';

vi.mock('../../api/client', () => ({
  request: vi.fn(),
  ApiError: class extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
    }
  },
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const initial: FeedbackTriage = {
  feedbackId: 1,
  status: 'closed',
  priority: 'normal',
  resolutionNote: 'Saved note',
  duplicateOfId: 2,
  duplicateTargetAvailable: false,
  duplicateCount: 0,
  githubIssueUrl: null,
  revision: 7,
  updatedAt: null,
  updatedBy: null,
};

function setup() {
  const reload = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <FeedbackTriageForm initial={initial} reload={reload} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), reload };
}

it('saves explicit nulls with the expected revision and retains closed status when unlinking', async () => {
  vi.mocked(request).mockResolvedValue({
    ...initial,
    revision: 8,
    resolutionNote: null,
    duplicateOfId: null,
  });
  const { user } = setup();
  await user.clear(screen.getByLabelText('Resolution note'));
  await user.clear(screen.getByLabelText('Duplicate of submission ID'));
  await user.click(screen.getByRole('button', { name: 'Save triage' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  expect(request).toHaveBeenCalledWith('feedback/1/triage', expect.anything(), {
    method: 'PATCH',
    body: {
      expectedRevision: 7,
      status: 'closed',
      priority: 'normal',
      resolutionNote: null,
      duplicateOfId: null,
      githubIssueUrl: null,
    },
  });
});

it('preserves a conflict draft and requires an explicit reload without retrying', async () => {
  vi.mocked(request).mockRejectedValue(new ApiError(409, 'Changed on server'));
  const { user, reload } = setup();
  await user.type(screen.getByLabelText('Resolution note'), ' with my draft');
  await user.click(screen.getByRole('button', { name: 'Save triage' }));
  await screen.findByText('Changed on server');
  expect((screen.getByLabelText('Resolution note') as HTMLTextAreaElement).value).toBe(
    'Saved note with my draft',
  );
  expect((screen.getByRole('button', { name: 'Save triage' }) as HTMLButtonElement).disabled).toBe(
    true,
  );
  expect(request).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: 'Load current triage' }));
  expect(reload).toHaveBeenCalledTimes(1);
});
