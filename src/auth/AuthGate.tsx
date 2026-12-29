import { CommerceContext } from './CommerceContext';
import { Button, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { ApiError, request } from '../api/client';
import { contextSchema } from '../api/contracts';
import { queryClient } from '../app/queryClient';
import { SignInCard } from '../components/auth/SignInCard';
import { Failure, Loading } from '../components/Page';
import { config } from '../config/runtime';
import {
  AnnouncementAudienceContext,
  announcementAudienceMode,
} from '../features/announcements/audience';
import { signIn, signOut } from './auth';
import { useAuthLifecycle } from './lifecycle';
import { SignInRequiredError } from './SignInRequiredError';

export function AuthGate({ children }: { children: ReactNode }) {
  const lifecycle = useAuthLifecycle();
  const context = useQuery({
    enabled: lifecycle.state === 'active',
    queryKey: ['admin-context'],
    queryFn: ({ signal }) => request('context', contextSchema, { signal }),
    staleTime: 60000,
    // A stale time alone never rechecks a mounted operator. Stop polling after
    // denial or sign-out, and let visible tabs learn about role/policy changes.
    refetchInterval: (query) => (query.state.status === 'success' ? 60000 : false),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: (query) => (query.state.status === 'success' ? 'always' : false),
    retry: (count, error) =>
      count === 0 && error instanceof ApiError && (error.status === 0 || error.status >= 500),
  });
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [loginError, setLoginError] = useState<unknown>();
  const error = loginError ?? context.error;
  const signedOut = error instanceof SignInRequiredError && error.reason === 'signed-out';
  const requiresSignIn = context.error instanceof SignInRequiredError;
  const accessDenied =
    context.error instanceof ApiError && [401, 403].includes(context.error.status);
  const canRetryConnection = !loginError && !requiresSignIn && !accessDenied;

  const handleSignIn = () => {
    setLoginError(undefined);
    void signIn().catch(setLoginError);
  };

  useEffect(() => {
    if (context.isError || lifecycle.state !== 'active')
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'admin-context' });
  }, [context.isError, lifecycle.state]);

  useEffect(() => {
    let generation = 0;
    const lost = () => {
      const attempt = ++generation;
      setCheckingAccess(true);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'admin-context' });
      void queryClient.invalidateQueries({ queryKey: ['admin-context'] }).finally(() => {
        if (attempt === generation) setCheckingAccess(false);
      });
    };
    window.addEventListener('admin-access-lost', lost);
    return () => window.removeEventListener('admin-access-lost', lost);
  }, []);

  if (lifecycle.state !== 'active') {
    return (
      <SignInCard>
        <Typography role="status">
          {lifecycle.state === 'signing-out'
            ? 'Signing out…'
            : (lifecycle.error ?? 'Signed out of Kanban Admin.')}
        </Typography>
        {lifecycle.state === 'sign-out-failed' && (
          <Button onClick={() => void signOut()}>Retry sign out</Button>
        )}
        {lifecycle.state === 'signed-out' && (
          <Button variant="contained" size="large" onClick={handleSignIn}>
            Sign in with Microsoft
          </Button>
        )}
        {Boolean(loginError) && <Failure error={loginError} />}
      </SignInCard>
    );
  }

  if (context.isPending || checkingAccess) return <Loading />;

  if (context.isError) {
    return (
      <SignInCard>
        <Typography color="textSecondary">
          {config.authMode === 'local-dev'
            ? 'Connect to the explicitly enabled local development API to continue.'
            : 'Sign in with your assigned Microsoft account to manage product announcements, review feedback, and support your users.'}
        </Typography>
        {!signedOut && <Failure error={error} />}
        {config.authMode !== 'local-dev' && (
          <Button variant="contained" size="large" onClick={handleSignIn}>
            Sign in with Microsoft
          </Button>
        )}
        {canRetryConnection && (
          <Button onClick={() => void context.refetch()} disabled={context.isFetching}>
            {context.isFetching ? 'Connecting…' : 'Retry connection'}
          </Button>
        )}
      </SignInCard>
    );
  }

  return (
    <CommerceContext.Provider value={context.data.billingEnabled !== false}>
      <AnnouncementAudienceContext.Provider value={announcementAudienceMode(context.data)}>
        {children}
      </AnnouncementAudienceContext.Provider>
    </CommerceContext.Provider>
  );
}
