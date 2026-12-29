import { broadcastResponseToMainFrame } from '@azure/msal-browser/redirect-bridge';

void broadcastResponseToMainFrame().catch(() => {
  // Keep the response and provider errors out of page text and logs.
  const status = document.querySelector('[role="status"]');
  if (status) status.textContent = 'Could not complete sign-in. Return to Admin and try again.';
});
