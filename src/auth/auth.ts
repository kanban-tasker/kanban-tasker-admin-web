import type { PublicClientApplication } from '@azure/msal-browser';
import { getAuthLifecycle, setAuthLifecycle } from './lifecycle';
import { config } from '../config/runtime';
import { AppServiceAuth } from './AppServiceAuth';
import { SignInRequiredError } from './SignInRequiredError';

const staticWebApps = config.authMode === 'static-web-apps';
const initialSignInKey = 'kanban-admin-static-sign-in';

const hosted =
  config.authMode === 'app-service'
    ? new AppServiceAuth(
        (input, init) => fetch(input, init),
        (path) => window.location.assign(path),
        Date.now,
        () => {},
        () => window.location.pathname + window.location.search,
      )
    : undefined;

let msal: PublicClientApplication | undefined;

async function createMicrosoftClient() {
  const { PublicClientApplication } = await import('@azure/msal-browser');
  return new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: 'https://login.microsoftonline.com/' + config.tenantId,
      redirectUri: staticWebApps
        ? window.location.origin + '/auth-redirect.html'
        : window.location.origin,
      postLogoutRedirectUri: window.location.origin,
    },
    cache: { cacheLocation: 'sessionStorage' },
  });
}

let initialization: Promise<void> | undefined;

export function initializeAuth(): Promise<void> {
  return (initialization ??= (async () => {
    if (hosted) {
      // Easy Auth can append a platform session token after an explicit sign-in.
      // Authentication uses its cookie/token store; do not retain that URL payload.
      if (new URLSearchParams(window.location.hash.slice(1)).has('token')) {
        window.history.replaceState(
          window.history.state,
          '',
          window.location.pathname + window.location.search,
        );
      }
      await hosted.initialize();
      return;
    }
    if (config.authMode !== 'entra' && !staticWebApps) return;
    msal = await createMicrosoftClient();
    await msal.initialize();
    const result = await msal.handleRedirectPromise();
    msal.setActiveAccount(result?.account ?? msal.getAllAccounts()[0] ?? null);
  })().catch((error: unknown) => {
    // A failed redirect (for example an expired authorization code) must not
    // prevent the sign-in button from starting a new interactive request.
    if (staticWebApps || config.authMode === 'entra') {
      initialization = undefined;
      msal = undefined;
    }
    throw error;
  }));
}

export async function authorization(): Promise<Record<string, string>> {
  if (getAuthLifecycle().state !== 'active') throw new Error('You are signed out of Kanban Admin.');
  await initializeAuth();
  if (hosted) return hosted.authorizationHeaders();
  if (config.authMode === 'local-dev')
    return { 'X-Kanban-Dev-User': 'admin-local@example.invalid' };
  const account = msal?.getActiveAccount();
  if (!msal || !account) {
    if (staticWebApps && msal && !sessionStorage.getItem(initialSignInKey)) {
      sessionStorage.setItem(initialSignInKey, 'attempted');
      await msal.loginRedirect({ scopes: [config.apiScope] });
    }
    throw new SignInRequiredError();
  }
  const token = await msal.acquireTokenSilent({ account, scopes: [config.apiScope] });
  if (staticWebApps) sessionStorage.removeItem(initialSignInKey);
  return { Authorization: 'Bearer ' + token.accessToken };
}

export async function signIn() {
  await initializeAuth();
  if (hosted) return hosted.signIn();
  if (msal)
    await msal.loginRedirect({
      scopes: [config.apiScope],
      prompt: 'select_account',
      redirectStartPage: window.location.href,
    });
}

export async function signOut() {
  if (getAuthLifecycle().state === 'signing-out') return;
  setAuthLifecycle({ state: 'signing-out' });
  try {
    if (hosted) {
      await hosted.signOut();
      if (hosted.signOutState() === 'failed')
        throw new Error(hosted.errorMessage() ?? 'Sign-out could not be confirmed.');
    } else if (msal && staticWebApps) {
      await msal.clearCache();
      sessionStorage.removeItem(initialSignInKey);
      window.location.assign('/.auth/logout?post_logout_redirect_uri=/signed-out.html');
    } else if (msal) {
      await msal.logoutRedirect({ account: msal.getActiveAccount() });
    }
    setAuthLifecycle({ state: 'signed-out' });
  } catch {
    setAuthLifecycle({
      state: 'sign-out-failed',
      error: 'Sign-out could not be confirmed. Retry to clear the server session.',
    });
  }
}

export function rejectAuthorization(headers: Record<string, string>) {
  hosted?.rejectAuthorization(headers.authorization ?? headers.Authorization);
}
