import { useSyncExternalStore } from 'react';

type AuthLifecycle = {
  state: 'active' | 'signing-out' | 'signed-out' | 'sign-out-failed';
  error?: string;
};

let snapshot: AuthLifecycle = { state: 'active' };

const listeners = new Set<() => void>();

export function setAuthLifecycle(value: AuthLifecycle) {
  snapshot = value;
  listeners.forEach((listener) => listener());
}

export function getAuthLifecycle() {
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAuthLifecycle() {
  return useSyncExternalStore(subscribe, getAuthLifecycle);
}
