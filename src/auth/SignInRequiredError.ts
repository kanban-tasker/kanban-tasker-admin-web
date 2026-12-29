export class SignInRequiredError extends Error {
  constructor(
    message = 'Sign in with your assigned Microsoft account to continue.',
    public readonly reason: 'signed-out' | 'expired' | 'rejected' = 'signed-out',
  ) {
    super(message);
    this.name = 'SignInRequiredError';
  }
}
