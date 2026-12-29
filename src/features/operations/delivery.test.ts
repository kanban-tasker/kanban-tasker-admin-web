import { expect, it } from 'vitest';
import {
  attemptProviderLabel,
  deliveryGuidance,
  deliveryReason,
  deliveryStatus,
  providerLabel,
} from './delivery';

it.each(['preferences_disabled', 'no_active_endpoints'])(
  'labels skipped attempts without a provider for %s only',
  (errorCode) => {
    const skip = { status: 'skipped', errorCode, provider: 'unknown' };
    expect(attemptProviderLabel(skip)).toBe('No provider contacted');
    expect(attemptProviderLabel({ ...skip, provider: null })).toBe('No provider contacted');
    expect(attemptProviderLabel({ ...skip, status: 'rejected' })).toBe('Unknown provider');
    expect(attemptProviderLabel({ ...skip, errorCode: 'provider_unavailable' })).toBe(
      'Unknown provider',
    );
    expect(attemptProviderLabel({ ...skip, provider: 'fcm' })).toBe('Android (FCM)');
    expect(attemptProviderLabel({ ...skip, provider: 'private-fixture' })).toBe('Unknown provider');
  },
);

it.each([
  ['fcm_unregistered', 'Android registration no longer valid', /reopen the app/],
  ['subscription_gone', 'Browser subscription no longer valid', /affected browser/],
  ['fcm_sender_id_mismatch', 'Firebase sender mismatch', /same Firebase project/],
  ['fcm_invalid_request', 'Firebase rejected the message', /message fields/],
  ['apns_invalid_request', 'Apple rejected the message', /message fields/],
  ['web_push_invalid_request', 'Web Push message too large', /message size/],
  ['wns_413', 'Windows push message too large', /message size/],
  ['web_push_auth', 'Web Push authentication failed', /VAPID/],
  ['Forbidden', 'Apple denied the provider request', /APNs credentials/],
  ['ExpiredProviderToken', 'Apple provider token expired', /APNs credentials/],
  ['preferences_disabled', 'Push reminders turned off', /when this reminder ran/],
  ['delivery_unconfirmed', 'No retained delivery evidence', /no retained attempts/],
])('shows the approved diagnostic and appropriate guidance for %s', (code, label, guidance) => {
  expect(deliveryReason(code)).toEqual({ code, label });
  expect(deliveryGuidance(code)).toMatch(guidance);
});

it.each([
  'https://example.test/token',
  'fcm_unregistered:token',
  'apns_500extra',
  'web_push_invalid_request:token',
  'Forbidden by provider',
  'constructor',
  '__proto__',
])('withholds non-allowlisted provider data (%s)', (code) => {
  expect(deliveryReason(code)).toEqual({
    code: 'operation_failed',
    label: 'Specific reason unavailable',
  });
  expect(providerLabel(code)).toBe('Unknown provider');
});

it('keeps safe configuration and HTTP codes without attributing device receipt', () => {
  for (const code of ['web_push_408', 'web_push_429', 'wns_408', 'fcm_408', 'apns_408']) {
    expect(deliveryReason(code)?.code).toBe(code);
  }
  expect(deliveryReason('wns_410')?.code).toBe('wns_410');
  expect(deliveryReason('apns_disabled')?.label).toBe('Apple (APNs) disabled');
  expect(deliveryReason('workspace_archived')?.code).toBe('workspace_archived');
  expect(deliveryReason(null)).toBeNull();
  expect(deliveryStatus('delivered')).toBe('Provider accepted');
  expect(deliveryStatus('rejected')).toBe('Rejected');
  expect(deliveryStatus('permanent_failure')).toBe('Permanent failure');
});
