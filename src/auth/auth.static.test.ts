// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { authorization, initializeAuth, signIn } from './auth';

const mock = vi.hoisted(() => ({
  initialize: vi.fn(),
  handleRedirectPromise: vi.fn(),
  loginRedirect: vi.fn(),
}));

vi.mock('../config/runtime', () => ({
  config: { authMode: 'static-web-apps', apiScope: 'api://test/access_as_user' },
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

it('recovers from an expired redirect with one explicit sign-in and preserves the return page', async () => {
  window.history.replaceState(null, '', '/users');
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
});
