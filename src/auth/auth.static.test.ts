// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';

const mock = vi.hoisted(() => ({
  authMode: 'static-web-apps',
  initialize: vi.fn(),
  handleRedirectPromise: vi.fn(),
  loginRedirect: vi.fn(),
}));

vi.mock('../config/runtime', () => ({
  config: {
    get authMode() {
      return mock.authMode;
    },
    apiScope: 'api://test/access_as_user',
  },
}));

vi.mock('@azure/msal-browser', () => ({
  PublicClientApplication: class {
    initialize = mock.initialize;
    handleRedirectPromise = mock.handleRedirectPromise;
    loginRedirect = mock.loginRedirect;
    getAllAccounts = () => [];
    setActiveAccount = vi.fn();
    getActiveAccount = () => null;
  },
}));

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  sessionStorage.clear();
});

it.each(['static-web-apps', 'entra'])(
  '%s recovers from an expired redirect with one explicit sign-in and preserves the return page',
  async (mode) => {
    mock.authMode = mode;
    const { authorization, initializeAuth, signIn } = await import('./auth');
    window.history.replaceState(null, '', '/users');
    if (mode === 'static-web-apps')
      sessionStorage.setItem('kanban-admin-static-sign-in', 'attempted');
    const expired = new Error('invalid_grant: AADSTS70008');
    mock.handleRedirectPromise.mockRejectedValueOnce(expired).mockResolvedValue(null);
    const first = initializeAuth();
    expect(initializeAuth()).toBe(first);
    await expect(first).rejects.toBe(expired);
    await expect(authorization()).rejects.toMatchObject({ name: 'SignInRequiredError' });
    expect(mock.loginRedirect).not.toHaveBeenCalled();
    await signIn();
    expect(mock.initialize).toHaveBeenCalledTimes(2);
    expect(mock.loginRedirect).toHaveBeenCalledExactlyOnceWith({
      scopes: ['api://test/access_as_user'],
      prompt: 'select_account',
      redirectStartPage: window.location.href,
    });
  },
);
