import { SignInRequiredError } from './SignInRequiredError';

type HostedSession = {
  accessToken: string;
  label: string;
  expiresAt: number;
  checkedAt: number;
};

export type HostedSignOutState = 'none' | 'pending' | 'complete' | 'failed';

function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function readSession(value: unknown, now: number): HostedSession | null {
  if (!Array.isArray(value))
    throw new Error('Microsoft session information is unavailable. Please sign in again.');
  const identity = value.map(object).find((item) => item?.provider_name === 'aad');
  if (!identity) return null;
  const expiresAt =
    typeof identity.expires_on === 'string' ? Date.parse(identity.expires_on) : Number.NaN;
  if (
    typeof identity.access_token !== 'string' ||
    !identity.access_token ||
    !Number.isFinite(expiresAt)
  ) {
    throw new Error(
      'Microsoft sign-in did not supply a Kanban API token. Check the App Service token store and Kanban API login scope, then sign in again.',
    );
  }
  const claims = Array.isArray(identity.user_claims) ? identity.user_claims.map(object) : [];
  const label = claims.find((claim) =>
    [
      'preferred_username',
      'email',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
      'name',
    ].includes(String(claim?.typ)),
  )?.val;
  return {
    accessToken: identity.access_token,
    expiresAt,
    checkedAt: now,
    label: typeof label === 'string' && label ? label : 'Microsoft admin',
  };
}
/** App Service owns the session; the API still validates the delegated bearer token and roles. */
export class AppServiceAuth {
  private session: HostedSession | null = null;
  private pending: Promise<void> | undefined;
  private generation = 0;
  private readonly sessionRequests = new AbortController();
  private error: string | null = null;
  private logoutState: HostedSignOutState = 'none';
  private logoutPending: Promise<void> | undefined;
  private rejectedAccessToken: string | undefined;
  constructor(
    private readonly request: typeof fetch,
    private readonly navigate: (path: string) => void,
    private readonly now: () => number = Date.now,
    private readonly onChange: () => void = () => {},
    private readonly returnPath: () => string = () => '/',
  ) {}
  private publish(session: HostedSession | null, error: string | null = null): void {
    this.session = session;
    this.error = error;
    this.onChange();
  }
  private async read(
    path: string,
    signal = this.sessionRequests.signal,
    redirect: RequestRedirect = 'error',
  ): Promise<Response> {
    try {
      return await this.request(path, {
        credentials: 'same-origin',
        cache: 'no-store',
        redirect,
        signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      });
    } catch {
      throw new Error(
        'Microsoft session could not be checked. Retry, or sign in again if the session expired.',
      );
    }
  }
  private async loadSession(
    signal = this.sessionRequests.signal,
    allowLoginRedirect = false,
  ): Promise<HostedSession | null> {
    const response = await this.read('/.auth/me', signal, allowLoginRedirect ? 'manual' : 'error');
    // The required-auth gate redirects signed-out browser requests before /.auth/me.
    if (allowLoginRedirect && response.type === 'opaqueredirect') return null;
    if (response.status === 401) return null;
    if (response.status === 403)
      throw new Error('Your Microsoft account is not permitted to access Kanban Admin.');
    if (!response.ok)
      throw new Error('Microsoft session is temporarily unavailable. Please retry.');
    let value: unknown;
    try {
      value = await response.json();
    } catch {
      throw new Error('Microsoft session information is unavailable. Please sign in again.');
    }
    return readSession(value, this.now());
  }
  private async renewSession(): Promise<HostedSession | null> {
    const response = await this.read('/.auth/refresh');
    if (response.status === 401 || response.status === 403)
      throw new SignInRequiredError(
        'Your Microsoft session expired or access was removed. Please sign in again.',
        'expired',
      );
    if (!response.ok)
      throw new Error('Microsoft session could not be refreshed. Please retry or sign in again.');
    const renewed = await this.loadSession();
    if (renewed && renewed.expiresAt <= this.now() + 60000)
      throw new SignInRequiredError(
        'The Kanban API token has expired. Please sign in again.',
        'expired',
      );
    return renewed;
  }
  private async synchronize(): Promise<void> {
    const generation = this.generation;
    try {
      const session = await this.loadSession();
      if (generation !== this.generation) return;
      const current =
        session && session.expiresAt <= this.now() + 60000 ? await this.renewSession() : session;
      if (current && current.accessToken === this.rejectedAccessToken)
        throw new SignInRequiredError(
          'The Kanban API rejected this Microsoft session. Sign in again.',
          'rejected',
        );
      if (generation === this.generation)
        this.publish(current, current ? null : 'Sign in to Kanban Admin to continue.');
    } catch (error) {
      if (generation === this.generation)
        this.publish(
          null,
          error instanceof Error
            ? error.message
            : 'Microsoft session is unavailable. Please sign in again.',
        );
      throw error;
    }
  }
  async initialize(): Promise<void> {
    if (this.sessionRequests.signal.aborted) return;
    if (!this.pending)
      this.pending = this.synchronize().finally(() => {
        this.pending = undefined;
      });
    await this.pending;
  }
  async authorizationHeaders(): Promise<Record<string, string>> {
    if (
      !this.session ||
      this.session.checkedAt + 60000 <= this.now() ||
      this.session.expiresAt <= this.now() + 60000
    ) {
      await this.initialize();
    }
    if (!this.session) throw new SignInRequiredError('Sign in to Kanban Admin to continue.');
    return { authorization: `Bearer ${this.session.accessToken}` };
  }
  isSignedIn(): boolean {
    return Boolean(this.session && this.session.expiresAt > this.now());
  }
  accountLabel(): string | null {
    return this.session?.label ?? null;
  }
  errorMessage(): string | null {
    return this.error;
  }
  signOutState(): HostedSignOutState {
    return this.logoutState;
  }
  rejectAuthorization(authorization: string | undefined): void {
    if (!this.session || authorization !== `Bearer ${this.session.accessToken}`) return;
    this.rejectedAccessToken = this.session.accessToken;
    this.generation++;
    this.publish(null, 'The Kanban API rejected this Microsoft session. Sign in again.');
  }
  signIn(): void {
    const path = this.returnPath();
    const url = new URL(path, 'https://kanban-admin.invalid');
    const safePath =
      path.startsWith('/') &&
      url.origin === 'https://kanban-admin.invalid' &&
      !url.pathname.startsWith('/.auth/')
        ? url.pathname + url.search + url.hash
        : '/';
    this.navigate('/.auth/login/aad?post_login_redirect_uri=' + encodeURIComponent(safePath));
  }
  private async clearPlatformSession(): Promise<void> {
    const signal = AbortSignal.timeout(20000);
    // Apply the platform's cookie deletion and token-store cleanup without following
    // its redirect to Microsoft's global SSO logout. Confirm the app session is gone.
    const response = await this.read('/.auth/logout', signal, 'manual');
    if (response.type !== 'opaqueredirect' && !response.ok)
      throw new Error('Platform sign-out failed.');
    if (await this.loadSession(signal, true))
      throw new Error('The platform session is still active.');
  }
  signOut(): Promise<void> {
    if (this.logoutPending) return this.logoutPending;
    this.generation++;
    this.sessionRequests.abort();
    this.rejectedAccessToken = undefined;
    this.logoutState = 'pending';
    this.publish(null);
    this.logoutPending = this.clearPlatformSession()
      .then(() => {
        this.logoutState = 'complete';
        this.publish(null);
      })
      .catch(() => {
        this.logoutState = 'failed';
        this.publish(null, 'Kanban Admin sign-out could not be confirmed. Please retry sign-out.');
      })
      .finally(() => {
        this.logoutPending = undefined;
      });
    return this.logoutPending;
  }
}
