import { broadcastResponseToMainFrame } from '@azure/msal-browser/redirect-bridge';

void broadcastResponseToMainFrame().catch(() => {
  const status = document.querySelector('[role="status"]');
  if (status)
    status.textContent = 'Microsoft sign-in could not finish. Reopen Kanban Admin to retry.';
});
